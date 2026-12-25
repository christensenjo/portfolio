use laravel::config::Section;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use crate::config::{Basketball, Goodreads, Letterboxd, Spotify, Steam, Strava};
use crate::services::{goodreads, jazz, letterboxd, spotify, steam, strava};

pub async fn show(
    letterboxd: Section<Letterboxd>,
    spotify: Section<Spotify>,
    goodreads: Section<Goodreads>,
    steam: Section<Steam>,
    strava: Section<Strava>,
    basketball: Section<Basketball>,
) -> Page {
    head::merge(Head::new().title("about"));

    let letterboxd = Letterboxd::clone(&letterboxd);
    let spotify = Spotify::clone(&spotify);
    let goodreads = Goodreads::clone(&goodreads);
    let steam = Steam::clone(&steam);
    let strava = Strava::clone(&strava);
    let basketball = Basketball::clone(&basketball);

    // Separate groups, so a slow feed or API doesn't hold back another's cell.
    inertia::render(
        "me",
        props! {
            reviews => inertia::defer(async move || letterboxd::recent_reviews(&letterboxd).await),
            spotify => inertia::defer(async move || spotify::top_items(&spotify).await).group("spotify"),
            books => inertia::defer(async move || goodreads::shelf(&goodreads).await).group("books"),
            games => inertia::defer(async move || steam::library(&steam).await).group("games"),
            running => inertia::defer(async move || strava::running(&strava).await).group("running"),
            jazz => inertia::defer(async move || jazz::games(&basketball).await).group("jazz"),
        },
    )
}
