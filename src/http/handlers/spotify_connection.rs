use laravel::auth::social;
use laravel::config::Section;
use laravel::http::header::{CACHE_CONTROL, REFERRER_POLICY};
use laravel::prelude::*;

use crate::config::Spotify;
use crate::services::spotify;

#[laravel::query]
pub struct ConnectKey {
    pub key: Option<String>,
}

/// Sends Joel to Spotify to grant the site read-only access.
pub async fn create(config: Section<Spotify>, Query(query): Query<ConnectKey>) -> laravel::Result<Redirect> {
    if !query.key.is_some_and(|key| config.is_connect_key(&key)) {
        return Err(laravel::abort(404));
    }

    social::redirect(spotify::PROVIDER)
}

/// Shows the refresh token Spotify issued, once, for Joel to store in `SPOTIFY_REFRESH_TOKEN`.
pub async fn store(config: Section<Spotify>) -> laravel::Result<Response> {
    if !config.is_connectable() {
        return Err(laravel::abort(404));
    }

    let connection = social::user(spotify::PROVIDER).await?;
    let refresh_token = connection
        .token
        .refresh
        .ok_or_else(|| social::Error::Provider("Spotify issued no refresh token".to_owned()))?;

    Ok((
        [(CACHE_CONTROL, "no-store"), (REFERRER_POLICY, "no-referrer")],
        format!("SPOTIFY_REFRESH_TOKEN={refresh_token}\n"),
    )
        .into_response())
}
