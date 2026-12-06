use std::collections::HashMap;

use laravel::foundation::ApplicationBuilder;
use laravel::http::client;
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use url::Url;

const CONNECT_SECRET: &str = "test-connect-secret-0123456789abcdef";

fn with_client() -> ApplicationBuilder {
    app::testing::configure().with_envs([
        ("SPOTIFY_CLIENT_ID", "spotify-client-id"),
        ("SPOTIFY_CLIENT_SECRET", "spotify-client-secret"),
    ])
}

fn connectable() -> Application {
    with_client()
        .with_envs([("SPOTIFY_CONNECT_SECRET", CONNECT_SECRET)])
        .create()
}

fn unconnectable() -> Application {
    with_client().create()
}

/// Visit the connect route with the secret, and return its response with the authorization URL.
async fn start(app: &Application) -> (TestResponse, Url) {
    let response = app.get(format!("/spotify/connect?key={CONNECT_SECRET}")).await;
    let location = response.header("location").expect("the connect route redirects");
    let authorize = Url::parse(location).unwrap();

    (response, authorize)
}

fn query_of(url: &Url) -> HashMap<String, String> {
    url.query_pairs().into_owned().collect()
}

#[laravel::test(app = unconnectable)]
async fn the_connect_routes_are_not_found_when_the_secret_is_unset(app: Application) {
    let http = client::fake();

    app.get("/spotify/connect?key=anything").await.assert_not_found();
    app.get("/auth/spotify/callback?code=code&state=state")
        .await
        .assert_not_found();

    http.assert_nothing_sent();
}

#[laravel::test(app = connectable)]
async fn the_connect_route_is_not_found_without_the_right_key(app: Application) {
    app.get("/spotify/connect").await.assert_not_found();
    app.get("/spotify/connect?key=").await.assert_not_found();
    app.get("/spotify/connect?key=wrong-secret").await.assert_not_found();
}

#[laravel::test(app = connectable)]
async fn the_connect_route_asks_spotify_for_read_only_scopes(app: Application) {
    let (_, authorize) = start(&app).await;
    let query = query_of(&authorize);

    assert_eq!(authorize.host_str(), Some("accounts.spotify.com"));
    assert_eq!(authorize.path(), "/authorize");
    assert_eq!(query["client_id"], "spotify-client-id");
    assert_eq!(
        query["scope"],
        "user-read-currently-playing user-read-recently-played user-top-read"
    );
    assert_eq!(
        query["redirect_uri"],
        "https://joelchristensen.dev/auth/spotify/callback"
    );
    assert_eq!(query["code_challenge_method"], "S256");
    assert!(!query["state"].is_empty());
}

#[laravel::test(app = connectable)]
async fn the_callback_shows_the_refresh_token_once(app: Application) {
    let http = client::fake()
        .with(
            "accounts.spotify.com/api/token",
            json!({
                "access_token": "access-from-spotify",
                "token_type": "Bearer",
                "expires_in": 3600,
                "refresh_token": "refresh-from-spotify",
                "scope": "user-read-currently-playing user-read-recently-played user-top-read",
            }),
        )
        .with("api.spotify.com/v1/me", json!({ "id": "joel", "display_name": "Joel" }))
        .prevent_stray_requests();
    let (started, authorize) = start(&app).await;
    let callback = format!(
        "/auth/spotify/callback?code=spotify-code&state={}",
        query_of(&authorize)["state"]
    );

    let response = app.get(&callback).with_cookies_from(&started).await;

    response
        .assert_ok()
        .assert_header("cache-control", "no-store")
        .assert_header("referrer-policy", "no-referrer");
    assert_eq!(response.text(), "SPOTIFY_REFRESH_TOKEN=refresh-from-spotify\n");
    http.assert_sent(|request| {
        request.url() == "https://accounts.spotify.com/api/token" && request.data()["code"] == "spotify-code"
    });

    app.get(&callback).with_cookies_from(&started).await.assert_forbidden();
}

#[laravel::test(app = connectable)]
async fn the_callback_is_forbidden_without_a_connect_this_session_started(app: Application) {
    let http = client::fake();
    let (started, _) = start(&app).await;

    app.get("/auth/spotify/callback?code=spotify-code&state=forged")
        .with_cookies_from(&started)
        .await
        .assert_forbidden();
    app.get("/auth/spotify/callback?code=spotify-code&state=forged")
        .await
        .assert_forbidden();

    http.assert_nothing_sent();
}
