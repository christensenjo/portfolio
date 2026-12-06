use laravel::config::Section;
use laravel::prelude::*;

use crate::config::Spotify;
use crate::services::spotify::{self, NowPlaying};

pub async fn show(config: Section<Spotify>) -> Json<Option<NowPlaying>> {
    Json(spotify::now_playing(&config).await)
}
