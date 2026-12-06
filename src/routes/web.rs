use laravel::prelude::*;

use crate::http::handlers::{home, work};

pub fn routes(route: &mut Router) {
    route.get("/", home::show);
    route.get("/work/{slug}", work::show);

    route.fallback(async || laravel::abort(404));
}
