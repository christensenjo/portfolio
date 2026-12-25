use laravel::config::Section;

use super::present;

/// Joel's Steam account. Its game details have to be public for the API to list them.
#[derive(Clone, Section)]
pub struct Steam {
    #[env("STEAM_API_KEY")]
    api_key: Option<String>,
    /// The 17-digit SteamID64.
    #[env("STEAM_ID")]
    steam_id: Option<String>,
}

impl Steam {
    /// The API key and Steam ID, once both are set.
    pub fn account(&self) -> Option<(&str, &str)> {
        Some((present(&self.api_key)?, present(&self.steam_id)?))
    }
}
