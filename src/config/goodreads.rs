use laravel::config::Section;

use super::present;

const DEFAULT_SHELF: &str = "currently-reading";

/// Joel's Goodreads profile, whose shelves are public.
#[derive(Clone, Section)]
pub struct Goodreads {
    /// The number in the profile's URL, `goodreads.com/user/show/{id}`.
    #[env("GOODREADS_USER_ID")]
    user_id: Option<String>,
    /// The shelf to show. Recent reads show instead while it's empty.
    #[env("GOODREADS_SHELF")]
    shelf: Option<String>,
}

impl Goodreads {
    pub fn user_id(&self) -> Option<&str> {
        present(&self.user_id)
    }

    pub fn shelf(&self) -> &str {
        present(&self.shelf).unwrap_or(DEFAULT_SHELF)
    }
}
