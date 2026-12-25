mod basketball;
mod goodreads;
mod letterboxd;
mod spotify;
mod steam;
mod strava;

pub use basketball::Basketball;
pub use goodreads::Goodreads;
pub use letterboxd::Letterboxd;
pub use spotify::Spotify;
pub use steam::Steam;
pub use strava::{Strava, StravaCredentials};

// An empty variable, as in `SPOTIFY_CONNECT_SECRET=`, counts as unset...
fn present(value: &Option<String>) -> Option<&str> {
    value.as_deref().filter(|value| !value.is_empty())
}
