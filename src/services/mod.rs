pub mod goodreads;
pub mod jazz;
pub mod letterboxd;
pub mod spotify;
pub mod steam;
pub mod strava;

use laravel::cache;
use laravel::prelude::*;
use laravel::time::Span;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Fetched<T> {
    value: Option<T>,
}

/// The cached value at `key`, or a fresh one kept for `lifetime`. A failed fetch is cached too, but briefly,
/// so an outage doesn't stall every page view on a third party.
async fn cached<T: Serialize + DeserializeOwned + Send + Sync + 'static>(
    key: &str,
    lifetime: Span,
    fetch: impl Future<Output = Option<T>>,
) -> Option<T> {
    if let Ok(Some(fetched)) = cache::get::<Fetched<T>>(key).await {
        return fetched.value;
    }

    let fetched = Fetched { value: fetch.await };
    let lifetime = if fetched.value.is_some() {
        lifetime
    } else {
        10.minutes()
    };
    if let Err(error) = cache::put(key, &fetched, lifetime).await {
        tracing::warn!(%error, key, "couldn't cache a third party's response");
    }

    fetched.value
}
