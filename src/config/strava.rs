use laravel::config::Section;

use super::present;

/// Joel's Strava connection: an API application, and a refresh token it was granted with `activity:read`.
#[derive(Clone, Section)]
pub struct Strava {
    #[env("STRAVA_CLIENT_ID")]
    client_id: Option<String>,
    #[env("STRAVA_CLIENT_SECRET")]
    client_secret: Option<String>,
    #[env("STRAVA_REFRESH_TOKEN")]
    refresh_token: Option<String>,
    /// Adds the year's totals and a profile link when it's set.
    #[env("STRAVA_ATHLETE_ID")]
    athlete_id: Option<String>,
}

pub struct StravaCredentials<'a> {
    pub client_id: &'a str,
    pub client_secret: &'a str,
    pub refresh_token: &'a str,
}

impl Strava {
    /// What a token refresh needs, once all of it is set.
    pub fn credentials(&self) -> Option<StravaCredentials<'_>> {
        Some(StravaCredentials {
            client_id: present(&self.client_id)?,
            client_secret: present(&self.client_secret)?,
            refresh_token: present(&self.refresh_token)?,
        })
    }

    pub fn athlete_id(&self) -> Option<&str> {
        present(&self.athlete_id)
    }
}
