use laravel::prelude::*;

use crate::http::handlers::{home, me, spotify_connection, system, work};

pub fn routes(route: &mut Router) {
    route.get("/", home::show);
    route.get("/work/{slug}", work::show);
    route.get("/system", system::show);
    route.get("/me", me::show);

    route.get("/spotify/connect", spotify_connection::create);
    route.get("/auth/spotify/callback", spotify_connection::store);

    route.fallback(async || laravel::abort(404));
}
