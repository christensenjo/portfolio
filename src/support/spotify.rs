use laravel::auth::social::{self, Profile, Tokens};
use laravel::http::client;
use serde::Deserialize;
use serde_json::Value;

/// The social login provider that connects Joel's account.
pub const PROVIDER: &str = "spotify";

pub const TOKEN_URL: &str = "https://accounts.spotify.com/api/token";
pub const API_URL: &str = "https://api.spotify.com/v1";

const AUTHORIZE_URL: &str = "https://accounts.spotify.com/authorize";
const SCOPES: [&str; 3] = [
    "user-read-currently-playing",
    "user-read-recently-played",
    "user-top-read",
];

/// Spotify's accounts service as a social login driver, granting only read-only scopes.
pub struct Driver;

impl social::Driver for Driver {
    fn authorize_url(&self) -> String {
        AUTHORIZE_URL.to_owned()
    }

    fn token_url(&self) -> String {
        TOKEN_URL.to_owned()
    }

    fn scopes(&self) -> &[&str] {
        &SCOPES
    }

    async fn user(&self, tokens: &Tokens<'_>) -> Result<Profile, social::Error> {
        let unreadable = |error: &dyn std::fmt::Display| {
            social::Error::Provider(format!("couldn't read the Spotify profile: {error}"))
        };
        let raw: Value = client::get(format!("{API_URL}/me"))
            .token(tokens.access_token())
            .accept_json()
            .ensure_successful()
            .await
            .and_then(|response| response.json())
            .map_err(|error| unreadable(&error))?;
        let account: Account = serde_json::from_value(raw.clone()).map_err(|error| unreadable(&error))?;

        Ok(Profile {
            id: account.id,
            name: account.display_name,
            raw,
            ..Profile::default()
        })
    }
}

#[derive(Deserialize)]
struct Account {
    id: String,
    display_name: Option<String>,
}
