use laravel::config::Section;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, Prop, props};

use crate::config::{Basketball, Letterboxd, Spotify, Steam};
use crate::services::{jazz, letterboxd, spotify, steam};

pub async fn show(
    letterboxd: Section<Letterboxd>,
    spotify: Section<Spotify>,
    steam: Section<Steam>,
    basketball: Section<Basketball>,
) -> Page {
    head::merge(Head::new().title("about"));

    let letterboxd = Letterboxd::clone(&letterboxd);
    let spotify = Spotify::clone(&spotify);
    let steam = Steam::clone(&steam);
    let basketball = Basketball::clone(&basketball);

    let reviews_on = letterboxd.feed_url().is_some();
    let spotify_on = spotify.refresh_token().is_some();
    let games_on = steam.account().is_some();
    let jazz_on = basketball.shows_games();

    // Separate groups, so a slow feed or API doesn't hold back another's cell.
    inertia::render(
        "me",
        props! {
            reviews => feed(reviews_on, "default", inertia::lazy(async move || letterboxd::recent_reviews(&letterboxd).await)),
            spotify => feed(spotify_on, "spotify", inertia::lazy(async move || spotify::top_items(&spotify).await)),
            games => feed(games_on, "games", inertia::lazy(async move || steam::library(&steam).await)),
            jazz => feed(jazz_on, "jazz", inertia::lazy(async move || jazz::games(&basketball).await)),
        },
    )
}

/// A feed that is on loads right after the first render, so a slow service doesn't hold up the page. One that is
/// off comes with the page: it resolves to nothing at once, and a request after the first render would only learn that.
fn feed(on: bool, group: &str, prop: Prop) -> Prop {
    if on { prop.group(group) } else { prop }
}
