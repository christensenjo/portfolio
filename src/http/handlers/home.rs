use laravel::config::Section;
use laravel::inertia::{self, Page, props};

use crate::config::{Letterboxd, Spotify};
use crate::services::{letterboxd, spotify};
use crate::work::Job;

pub async fn show(letterboxd: Section<Letterboxd>, spotify: Section<Spotify>) -> laravel::Result<Page> {
    let jobs = Job::all().await?;
    let letterboxd = Letterboxd::clone(&letterboxd);
    let spotify = Spotify::clone(&spotify);

    // Separate groups, so a slow feed or API doesn't hold back the other's cell...
    Ok(inertia::render(
        "home",
        props! {
            jobs => jobs,
            reviews => inertia::defer(async move || letterboxd::recent_reviews(&letterboxd).await),
            spotify => inertia::defer(async move || spotify::top_items(&spotify).await).group("spotify"),
        },
    ))
}
