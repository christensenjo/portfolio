use laravel::config::Section;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use crate::config::{Letterboxd, Spotify};
use crate::services::{letterboxd, spotify};

pub async fn show(letterboxd: Section<Letterboxd>, spotify: Section<Spotify>) -> Page {
    head::merge(Head::new().exact_title("PLACEHOLDER: /me page title"));

    let letterboxd = Letterboxd::clone(&letterboxd);
    let spotify = Spotify::clone(&spotify);

    // Separate groups, so a slow feed or API doesn't hold back the other's cell.
    inertia::render(
        "me",
        props! {
            reviews => inertia::defer(async move || letterboxd::recent_reviews(&letterboxd).await),
            spotify => inertia::defer(async move || spotify::top_items(&spotify).await).group("spotify"),
        },
    )
}
