use laravel::inertia::{self, Page, props};

use crate::work::Job;

pub async fn show() -> laravel::Result<Page> {
    let jobs = Job::all().await?;

    Ok(inertia::render("home", props! { jobs => jobs }))
}
