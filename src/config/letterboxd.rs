use laravel::config::Section;

const USERNAME: &str = "joelbc";

/// Joel's Letterboxd profile, whose public RSS feed lists his latest reviews.
#[derive(Clone, Section)]
pub struct Letterboxd {
    /// Turn it off, as tests do, to skip the feed and hide the reviews.
    #[env("LETTERBOXD_REVIEWS", default = true)]
    reviews: bool,
}

impl Letterboxd {
    pub fn feed_url(&self) -> Option<String> {
        self.reviews.then(|| format!("https://letterboxd.com/{USERNAME}/rss/"))
    }
}
