use laravel::cache;
use laravel::http::client::{self, Response};
use laravel::prelude::*;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};

use crate::config::Spotify;
use crate::support::spotify::{API_URL, PROVIDER, TOKEN_URL};

const ACCESS_TOKEN_KEY: &str = "spotify.access_token";
const NOW_PLAYING_KEY: &str = "spotify.now_playing";
const TOP_ITEMS_KEY: &str = "spotify.top_items";
/// A cover shows at about 100px, and at twice that on dense screens.
const MIN_ART_WIDTH: u32 = 200;
const TOP_QUERY: &[(&str, &str)] = &[("limit", "5"), ("time_range", "short_term")];

/// The track Joel is listening to right now.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct NowPlaying {
    pub id: String,
    pub name: String,
    pub artists: Vec<String>,
    pub url: String,
}

/// Joel's top tracks and artists, with his profile for the "/spotify" link.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct TopItems {
    pub profile: String,
    pub tracks: Vec<TopTrack>,
    pub artists: Vec<TopArtist>,
}

impl TopItems {
    fn into_shown(self) -> Option<Self> {
        (!self.tracks.is_empty()).then_some(self)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TopTrack {
    #[serde(flatten)]
    pub track: NowPlaying,
    /// An album cover sharp enough for a full grid cell, about 300px square.
    pub art: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TopArtist {
    pub name: String,
    pub url: String,
}

/// The track playing on Joel's account, or `None` while nothing plays or the connection is broken.
pub async fn now_playing(spotify: &Spotify) -> Option<NowPlaying> {
    let refresh_token = spotify.refresh_token()?;

    cache::remember(NOW_PLAYING_KEY, 30.seconds(), async || {
        Ok(current_track(refresh_token).await)
    })
    .await
    .unwrap_or_else(|error| {
        tracing::warn!(%error, "couldn't cache Spotify's now playing");
        None
    })
}

async fn current_track(refresh_token: &str) -> Option<NowPlaying> {
    let access_token = access_token(refresh_token).await?;
    let response = client::get(format!("{API_URL}/me/player/currently-playing"))
        .token(&access_token)
        .accept_json()
        .await
        .inspect_err(|error| tracing::warn!(%error, "couldn't reach Spotify"))
        .ok()?;

    match response.status() {
        StatusCode::OK => response.json::<Playback>().ok()?.now_playing(),
        StatusCode::UNAUTHORIZED => {
            forget_access_token().await;
            None
        }
        StatusCode::NO_CONTENT => None,
        status => {
            tracing::warn!(%status, "Spotify couldn't read the playback state");
            None
        }
    }
}

/// Joel's most played tracks and artists of the last four weeks, or `None` while they can't be read.
pub async fn top_items(spotify: &Spotify) -> Option<TopItems> {
    let refresh_token = spotify.refresh_token()?;

    if let Ok(Some(items)) = cache::get::<TopItems>(TOP_ITEMS_KEY).await {
        return items.into_shown();
    }

    // A failure is cached as empty items, briefly, so an outage doesn't stall every page view...
    let (items, lifetime) = match fetch_top_items(refresh_token).await {
        Some(items) => (items, 6.hours()),
        None => (TopItems::default(), 10.minutes()),
    };
    if let Err(error) = cache::put(TOP_ITEMS_KEY, &items, lifetime).await {
        tracing::warn!(%error, "couldn't cache Spotify's top items");
    }

    items.into_shown()
}

async fn fetch_top_items(refresh_token: &str) -> Option<TopItems> {
    let access_token = access_token(refresh_token).await?;
    let (tracks, artists, profile) = tokio::join!(
        api::<Page<Track>>(&access_token, "/me/top/tracks", TOP_QUERY),
        api::<Page<Artist>>(&access_token, "/me/top/artists", TOP_QUERY),
        api::<Profile>(&access_token, "/me", &[]),
    );

    Some(TopItems {
        profile: profile?.external_urls.spotify?,
        tracks: tracks?.items.into_iter().filter_map(Track::into_top_track).collect(),
        artists: artists?.items.into_iter().filter_map(Artist::into_top_artist).collect(),
    })
}

async fn api<T: DeserializeOwned>(access_token: &str, path: &str, query: &[(&str, &str)]) -> Option<T> {
    let response = client::get(format!("{API_URL}{path}"))
        .query(query)
        .token(access_token)
        .accept_json()
        .timeout(3.seconds())
        .await
        .inspect_err(|error| tracing::warn!(%error, path, "couldn't reach Spotify"))
        .ok()?;

    match response.status() {
        StatusCode::OK => response
            .json()
            .inspect_err(|error| tracing::warn!(%error, path, "couldn't read Spotify's response"))
            .ok(),
        StatusCode::UNAUTHORIZED => {
            forget_access_token().await;
            None
        }
        StatusCode::FORBIDDEN => {
            tracing::warn!(
                path,
                "Spotify refused the request: reconnect at /spotify/connect to grant user-top-read and update SPOTIFY_REFRESH_TOKEN",
            );
            None
        }
        status => {
            tracing::warn!(%status, path, "Spotify couldn't serve the request");
            None
        }
    }
}

async fn forget_access_token() {
    if let Err(error) = cache::forget(ACCESS_TOKEN_KEY).await {
        tracing::warn!(%error, "couldn't forget Spotify's rejected access token");
    }
}

/// An access token for Joel's account, reused for the hour Spotify grants it.
async fn access_token(refresh_token: &str) -> Option<String> {
    if let Ok(Some(token)) = cache::get::<String>(ACCESS_TOKEN_KEY).await {
        return Some(token);
    }

    let response = refresh(refresh_token).await?;
    if !response.successful() {
        tracing::warn!(
            status = %response.status(),
            "Spotify refused the refresh token: reconnect at /spotify/connect and update SPOTIFY_REFRESH_TOKEN",
        );
        return None;
    }

    let grant: AccessGrant = response.json().ok()?;
    if grant.refresh_token.is_some_and(|rotated| rotated != refresh_token) {
        tracing::warn!(
            "Spotify rotated the refresh token: reconnect at /spotify/connect and update SPOTIFY_REFRESH_TOKEN"
        );
    }

    let lifetime = (grant.expires_in - 60).max(0);
    if let Err(error) = cache::put(ACCESS_TOKEN_KEY, &grant.access_token, lifetime.seconds()).await {
        tracing::warn!(%error, "couldn't cache Spotify's access token");
    }

    Some(grant.access_token)
}

async fn refresh(refresh_token: &str) -> Option<Response> {
    let config = laravel::config();
    let credentials = config.social.client(PROVIDER)?;

    client::post(TOKEN_URL)
        .basic_auth(&credentials.client_id, &credentials.client_secret)
        .accept_json()
        .form([("grant_type", "refresh_token"), ("refresh_token", refresh_token)])
        .await
        .inspect_err(|error| tracing::warn!(%error, "couldn't reach Spotify's token endpoint"))
        .ok()
}

#[derive(Deserialize)]
struct AccessGrant {
    access_token: String,
    expires_in: i64,
    refresh_token: Option<String>,
}

#[derive(Deserialize)]
struct Playback {
    is_playing: bool,
    currently_playing_type: String,
    item: Option<Track>,
}

impl Playback {
    fn now_playing(self) -> Option<NowPlaying> {
        if !self.is_playing || self.currently_playing_type != "track" {
            return None;
        }

        self.item?.into_now_playing()
    }
}

// Local files play with a null ID and no Spotify URL...
#[derive(Deserialize)]
struct Track {
    id: Option<String>,
    name: String,
    #[serde(default)]
    artists: Vec<Artist>,
    #[serde(default)]
    external_urls: ExternalUrls,
    album: Option<Album>,
}

impl Track {
    // Spotify lists album covers widest first...
    fn into_top_track(mut self) -> Option<TopTrack> {
        let images = self.album.take().map(|album| album.images).unwrap_or_default();
        let art = images
            .iter()
            .rfind(|image| image.width.is_some_and(|width| width >= MIN_ART_WIDTH))
            .or(images.first())
            .map(|image| image.url.clone());

        Some(TopTrack {
            track: self.into_now_playing()?,
            art,
        })
    }

    fn into_now_playing(self) -> Option<NowPlaying> {
        Some(NowPlaying {
            id: self.id?,
            name: self.name,
            artists: self.artists.into_iter().map(|artist| artist.name).collect(),
            url: self.external_urls.spotify?,
        })
    }
}

#[derive(Deserialize)]
struct Artist {
    name: String,
    #[serde(default)]
    external_urls: ExternalUrls,
}

impl Artist {
    fn into_top_artist(self) -> Option<TopArtist> {
        Some(TopArtist {
            name: self.name,
            url: self.external_urls.spotify?,
        })
    }
}

#[derive(Default, Deserialize)]
struct ExternalUrls {
    spotify: Option<String>,
}

#[derive(Deserialize)]
struct Album {
    #[serde(default)]
    images: Vec<Image>,
}

#[derive(Deserialize)]
struct Image {
    url: String,
    width: Option<u32>,
}

#[derive(Deserialize)]
struct Page<T> {
    items: Vec<T>,
}

#[derive(Deserialize)]
struct Profile {
    #[serde(default)]
    external_urls: ExternalUrls,
}
