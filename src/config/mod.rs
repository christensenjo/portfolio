mod basketball;
mod letterboxd;
mod spotify;
mod steam;

pub use basketball::Basketball;
pub use letterboxd::Letterboxd;
pub use spotify::Spotify;
pub use steam::Steam;

// An empty variable, as in `SPOTIFY_CONNECT_SECRET=`, counts as unset...
fn present(value: &Option<String>) -> Option<&str> {
    value.as_deref().filter(|value| !value.is_empty())
}
