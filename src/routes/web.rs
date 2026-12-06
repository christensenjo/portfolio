use laravel::prelude::*;

use crate::http::handlers::{home, spotify_connection};

pub fn routes(route: &mut Router) {
    route.get("/", home::show);

    route.get("/spotify/connect", spotify_connection::create);
    route.get("/auth/spotify/callback", spotify_connection::store);

    route.fallback(async || laravel::abort(404));
}
