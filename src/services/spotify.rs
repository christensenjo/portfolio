use laravel::cache;
use laravel::http::client::{self, Response};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::config::Spotify;
use crate::support::spotify::{API_URL, PROVIDER, TOKEN_URL};

const ACCESS_TOKEN_KEY: &str = "spotify.access_token";
const NOW_PLAYING_KEY: &str = "spotify.now_playing";

/// The track Joel is listening to right now.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct NowPlaying {
    pub id: String,
    pub name: String,
    pub artists: Vec<String>,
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
            if let Err(error) = cache::forget(ACCESS_TOKEN_KEY).await {
                tracing::warn!(%error, "couldn't forget Spotify's rejected access token");
            }
            None
        }
        StatusCode::NO_CONTENT => None,
        status => {
            tracing::warn!(%status, "Spotify couldn't read the playback state");
            None
        }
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
}

impl Track {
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
}

#[derive(Default, Deserialize)]
struct ExternalUrls {
    spotify: Option<String>,
}
