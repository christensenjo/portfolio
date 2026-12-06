use laravel::http::client::{self, HttpFake, Request};
use laravel::testing::prelude::*;
use serde_json::Value;

const TOKEN_URL: &str = "https://accounts.spotify.com/api/token";
const CURRENTLY_PLAYING_URL: &str = "https://api.spotify.com/v1/me/player/currently-playing";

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

fn playing(is_playing: bool) -> Value {
    json!({
        "is_playing": is_playing,
        "currently_playing_type": "track",
        "item": {
            "id": "4uLU6hMCjMI75M1A2tKUQC",
            "name": "Never Gonna Give You Up",
            "type": "track",
            "artists": [{ "name": "Rick Astley" }, { "name": "A Friend" }],
            "external_urls": { "spotify": "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" },
        },
    })
}

fn spotify(currently_playing: impl Into<client::FakeHandler>) -> HttpFake {
    client::fake()
        .with(TOKEN_URL, access_token())
        .with(CURRENTLY_PLAYING_URL, currently_playing)
        .prevent_stray_requests()
}

fn is_token_request(request: &Request) -> bool {
    request.url() == TOKEN_URL
}

fn is_currently_playing_request(request: &Request) -> bool {
    request.url() == CURRENTLY_PLAYING_URL
}

fn count_sent(http: &HttpFake, matches: fn(&Request) -> bool) -> usize {
    http.sent().iter().filter(|request| matches(request)).count()
}

#[laravel::test]
async fn nothing_is_playing_without_a_refresh_token(app: Application) {
    let http = client::fake();

    app.get("/api/spotify/now-playing")
        .await
        .assert_ok()
        .assert_exact_json(Value::Null);

    http.assert_nothing_sent();
}

#[laravel::test(app = connected)]
async fn the_playing_track_is_returned(app: Application) {
    let http = spotify(playing(true));

    app.get("/api/spotify/now-playing")
        .await
        .assert_ok()
        .assert_exact_json(json!({
            "id": "4uLU6hMCjMI75M1A2tKUQC",
            "name": "Never Gonna Give You Up",
            "artists": ["Rick Astley", "A Friend"],
            "url": "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
        }));

    http.assert_sent(|request| {
        is_token_request(request)
            && request.data()["grant_type"] == "refresh_token"
            && request.data()["refresh_token"] == "refresh-token"
            && request
                .header("authorization")
                .is_some_and(|value| value.starts_with("Basic "))
    });
    http.assert_sent(|request| {
        is_currently_playing_request(request) && request.has_header("authorization", "Bearer access-token")
    });
}

#[laravel::test(app = connected)]
async fn now_playing_is_cached_briefly_and_the_access_token_for_its_lifetime(app: Application) {
    let http = spotify(playing(true));

    app.get("/api/spotify/now-playing").await.assert_ok();
    app.get("/api/spotify/now-playing").await.assert_ok();
    http.assert_sent_count(2);

    app.travel(31.seconds());
    app.get("/api/spotify/now-playing").await.assert_ok();
    assert_eq!(count_sent(&http, is_token_request), 1);
    assert_eq!(count_sent(&http, is_currently_playing_request), 2);

    app.travel(1.hours());
    app.get("/api/spotify/now-playing").await.assert_ok();
    assert_eq!(count_sent(&http, is_token_request), 2);
}

#[laravel::test(app = connected)]
async fn nothing_is_playing_when_playback_is_paused(app: Application) {
    let _http = spotify(playing(false));

    app.get("/api/spotify/now-playing").await.assert_exact_json(Value::Null);
}

#[laravel::test(app = connected)]
async fn nothing_is_playing_when_spotify_has_no_playback(app: Application) {
    let _http = spotify(204);

    app.get("/api/spotify/now-playing").await.assert_exact_json(Value::Null);
}

#[laravel::test(app = connected)]
async fn podcasts_are_not_shown(app: Application) {
    let _http = spotify(json!({
        "is_playing": true,
        "currently_playing_type": "episode",
        "item": null,
    }));

    app.get("/api/spotify/now-playing").await.assert_exact_json(Value::Null);
}

#[laravel::test(app = connected)]
async fn nothing_is_playing_when_the_refresh_token_is_invalid(app: Application) {
    let http = client::fake()
        .with(
            TOKEN_URL,
            client::response()
                .status(400)
                .json(json!({ "error": "invalid_grant", "error_description": "Refresh token revoked" })),
        )
        .prevent_stray_requests();

    app.get("/api/spotify/now-playing")
        .await
        .assert_ok()
        .assert_exact_json(Value::Null);

    http.assert_not_sent(is_currently_playing_request);
}

#[laravel::test(app = connected)]
async fn a_rejected_access_token_is_refreshed_on_the_next_request(app: Application) {
    let http = spotify(client::sequence().push(401).push(playing(true)));

    app.get("/api/spotify/now-playing").await.assert_exact_json(Value::Null);
    app.travel(31.seconds());
    app.get("/api/spotify/now-playing")
        .await
        .assert_json_path("name", "Never Gonna Give You Up");

    assert_eq!(count_sent(&http, is_token_request), 2);
}

#[laravel::test(app = connected)]
async fn nothing_is_playing_when_spotify_is_down(app: Application) {
    let _http = spotify(503);

    app.get("/api/spotify/now-playing")
        .await
        .assert_ok()
        .assert_exact_json(Value::Null);
}
