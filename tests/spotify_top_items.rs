use laravel::http::client::{self, HttpFake, Request};
use laravel::inertia::AssertablePage;
use laravel::testing::prelude::*;
use serde_json::Value;

const TOKEN_URL: &str = "https://accounts.spotify.com/api/token";
const TOP_TRACKS_URL: &str = "https://api.spotify.com/v1/me/top/tracks";
const TOP_ARTISTS_URL: &str = "https://api.spotify.com/v1/me/top/artists";
const PROFILE_URL: &str = "https://api.spotify.com/v1/me";

fn connected() -> Application {
    app::testing::configure()
        .with_envs([
            ("SPOTIFY_REFRESH_TOKEN", "refresh-token"),
            ("SPOTIFY_CLIENT_ID", "spotify-client-id"),
            ("SPOTIFY_CLIENT_SECRET", "spotify-client-secret"),
        ])
        .create()
}

fn access_token() -> Value {
    json!({
        "access_token": "access-token",
        "token_type": "Bearer",
        "expires_in": 3600,
        "scope": "user-read-currently-playing user-read-recently-played user-top-read",
    })
}

fn track(id: &str, name: &str, artists: &[&str]) -> Value {
    json!({
        "id": id,
        "name": name,
        "type": "track",
        "artists": artists.iter().map(|name| json!({ "name": name })).collect::<Vec<_>>(),
        "album": {
            "name": format!("{name} (Album)"),
            "images": [
                { "url": format!("https://i.scdn.co/image/{id}-640"), "width": 640, "height": 640 },
                { "url": format!("https://i.scdn.co/image/{id}-300"), "width": 300, "height": 300 },
                { "url": format!("https://i.scdn.co/image/{id}-64"), "width": 64, "height": 64 },
            ],
        },
        "external_urls": { "spotify": format!("https://open.spotify.com/track/{id}") },
    })
}

fn top_tracks() -> Value {
    json!({
        "items": [
            track("t1", "Them Changes", &["Thundercat"]),
            track("t2", "Dragonball Durag", &["Thundercat"]),
            track("t3", "Tokyo", &["Thundercat", "A Friend"]),
            track("t4", "Funny Thing", &["Thundercat"]),
            track("t5", "Show You The Way", &["Thundercat", "Kenny Loggins", "Michael McDonald"]),
        ],
        "limit": 5,
        "total": 50,
    })
}

fn top_artists() -> Value {
    json!({
        "items": [
            { "name": "Thundercat", "external_urls": { "spotify": "https://open.spotify.com/artist/a1" } },
            { "name": "Flying Lotus", "external_urls": { "spotify": "https://open.spotify.com/artist/a2" } },
        ],
    })
}

fn profile() -> Value {
    json!({
        "id": "joel",
        "display_name": "Joel Christensen",
        "external_urls": { "spotify": "https://open.spotify.com/user/joel" },
    })
}

fn spotify(tracks: impl Into<client::FakeHandler>) -> HttpFake {
    client::fake()
        .with(TOKEN_URL, access_token())
        .with(&format!("{TOP_TRACKS_URL}*"), tracks)
        .with(&format!("{TOP_ARTISTS_URL}*"), top_artists())
        .with(PROFILE_URL, profile())
        .prevent_stray_requests()
}

fn is_top_tracks_request(request: &Request) -> bool {
    request.url().starts_with(TOP_TRACKS_URL)
}

fn is_api_request(request: &Request) -> bool {
    request.url().starts_with("https://api.spotify.com/")
}

async fn home(app: &Application) -> AssertablePage {
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .load_deferred_props()
        .await
}

#[laravel::test(app = connected)]
async fn top_items_load_after_the_first_render(app: Application) {
    let http = spotify(top_tracks());

    app.get("/")
        .await
        .assert_inertia()
        .missing("spotify")
        .deferred("spotify", &["spotify"]);

    http.assert_nothing_sent();
}

#[laravel::test(app = connected)]
async fn the_home_page_shows_joels_top_tracks_and_artists(app: Application) {
    let http = spotify(top_tracks());

    home(&app)
        .await
        .equals("spotify.profile", "https://open.spotify.com/user/joel")
        .has_count("spotify.tracks", 5)
        .first("spotify.tracks", |track| {
            track
                .equals("id", "t1")
                .equals("name", "Them Changes")
                .equals("artists", json!(["Thundercat"]))
                .equals("url", "https://open.spotify.com/track/t1")
                .equals("art", "https://i.scdn.co/image/t1-64")
        })
        .equals("spotify.tracks.2.artists", json!(["Thundercat", "A Friend"]))
        .equals(
            "spotify.artists",
            json!([
                { "name": "Thundercat", "url": "https://open.spotify.com/artist/a1" },
                { "name": "Flying Lotus", "url": "https://open.spotify.com/artist/a2" },
            ]),
        );

    for url in [TOP_TRACKS_URL, TOP_ARTISTS_URL] {
        http.assert_sent(|request| {
            request.url() == format!("{url}?limit=5&time_range=short_term")
                && request.has_header("authorization", "Bearer access-token")
        });
    }
}

#[laravel::test(app = connected)]
async fn top_items_are_cached_for_hours(app: Application) {
    let http = spotify(top_tracks());

    home(&app).await;
    app.travel(5.hours());
    home(&app).await.has_count("spotify.tracks", 5);
    assert_eq!(
        http.sent()
            .iter()
            .filter(|request| is_top_tracks_request(request))
            .count(),
        1
    );

    app.travel(2.hours());
    home(&app).await;
    assert_eq!(
        http.sent()
            .iter()
            .filter(|request| is_top_tracks_request(request))
            .count(),
        2
    );
}

#[laravel::test]
async fn top_items_are_hidden_without_a_refresh_token(app: Application) {
    let http = client::fake();

    home(&app).await.equals("spotify", Value::Null);

    http.assert_nothing_sent();
}

#[laravel::test(app = connected)]
async fn top_items_are_hidden_when_the_refresh_token_is_invalid(app: Application) {
    let http = client::fake()
        .with(
            TOKEN_URL,
            client::response()
                .status(400)
                .json(json!({ "error": "invalid_grant", "error_description": "Refresh token revoked" })),
        )
        .prevent_stray_requests();

    home(&app).await.equals("spotify", Value::Null);

    http.assert_not_sent(is_api_request);
}

#[laravel::test(app = connected)]
async fn top_items_are_hidden_when_the_token_lacks_the_top_read_scope(app: Application) {
    let _http = spotify(client::response().status(403).json(json!({
        "error": { "status": 403, "message": "Insufficient client scope" },
    })));

    home(&app).await.equals("spotify", Value::Null);
}

#[laravel::test(app = connected)]
async fn top_items_are_hidden_when_spotify_is_down(app: Application) {
    let _http = spotify(503);

    home(&app).await.equals("spotify", Value::Null);
}

#[laravel::test(app = connected)]
async fn top_items_are_hidden_when_spotify_is_unreachable(app: Application) {
    let _http = spotify(client::failed_connection());

    home(&app).await.equals("spotify", Value::Null);
}

#[laravel::test(app = connected)]
async fn top_items_are_hidden_when_joel_has_no_top_tracks(app: Application) {
    let _http = spotify(json!({ "items": [] }));

    home(&app).await.equals("spotify", Value::Null);
}

#[laravel::test(app = connected)]
async fn a_failed_fetch_is_retried_after_a_few_minutes(app: Application) {
    let http = spotify(client::sequence().push(503).push(top_tracks()));

    home(&app).await.equals("spotify", Value::Null);
    home(&app).await.equals("spotify", Value::Null);
    assert_eq!(
        http.sent()
            .iter()
            .filter(|request| is_top_tracks_request(request))
            .count(),
        1
    );

    app.travel(11.minutes());
    home(&app).await.has_count("spotify.tracks", 5);
}

#[laravel::test(app = connected)]
async fn a_rejected_access_token_is_refreshed_on_the_next_fetch(app: Application) {
    let http = spotify(client::sequence().push(401).push(top_tracks()));

    home(&app).await.equals("spotify", Value::Null);
    app.travel(11.minutes());
    home(&app).await.has_count("spotify.tracks", 5);

    http.assert_sent_count(2 + 3 + 3);
}
