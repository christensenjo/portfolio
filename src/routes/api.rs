use laravel::prelude::*;

use crate::http::handlers::spotify_now_playing;

pub fn routes(route: &mut Router) {
    route.get("/spotify/now-playing", spotify_now_playing::show);
}
