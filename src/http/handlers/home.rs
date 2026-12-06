use laravel::config::Section;
use laravel::inertia::{self, Page, props};

use crate::config::Letterboxd;
use crate::services::letterboxd;
use crate::work::Job;

pub async fn show(letterboxd: Section<Letterboxd>) -> laravel::Result<Page> {
    let jobs = Job::all().await?;
    let letterboxd = Letterboxd::clone(&letterboxd);

    Ok(inertia::render(
        "home",
        props! {
            jobs => jobs,
            reviews => inertia::defer(async move || letterboxd::recent_reviews(&letterboxd).await),
        },
    ))
}
