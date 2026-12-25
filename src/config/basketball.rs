use laravel::config::Section;

/// The Utah Jazz games under "basketball" on /me.
#[derive(Clone, Section)]
pub struct Basketball {
    /// Reads the Jazz schedule from ESPN's public feed. Off, the cell keeps its court drawing.
    #[env("BASKETBALL_NBA_FEED", default = false)]
    nba_feed: bool,
}

impl Basketball {
    pub fn shows_games(&self) -> bool {
        self.nba_feed
    }
}
