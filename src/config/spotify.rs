use laravel::config::Section;
use subtle::ConstantTimeEq;

/// Joel's Spotify connection. The OAuth client itself is read by social login from
/// `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`.
#[derive(Clone, Section)]
pub struct Spotify {
    /// Opens `/spotify/connect` to whoever passes it as `?key=`. The route is not found while it's unset.
    #[env("SPOTIFY_CONNECT_SECRET")]
    connect_secret: Option<String>,
    /// The refresh token that `/spotify/connect` shows once.
    #[env("SPOTIFY_REFRESH_TOKEN")]
    refresh_token: Option<String>,
}

impl Spotify {
    pub fn is_connectable(&self) -> bool {
        present(&self.connect_secret).is_some()
    }

    pub fn is_connect_key(&self, key: &str) -> bool {
        present(&self.connect_secret).is_some_and(|secret| bool::from(secret.as_bytes().ct_eq(key.as_bytes())))
    }

    pub fn refresh_token(&self) -> Option<&str> {
        present(&self.refresh_token)
    }
}

// An empty variable, as in `SPOTIFY_CONNECT_SECRET=`, must not open the route to an empty key...
fn present(value: &Option<String>) -> Option<&str> {
    value.as_deref().filter(|value| !value.is_empty())
}
