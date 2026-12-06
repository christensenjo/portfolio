use laravel::head;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::work::Job;

pub async fn show(Params(slug): Params<String>) -> laravel::Result<Page> {
    let job = Job::find(&slug).await?.or_abort(404)?;

    head::merge(&job);

    Ok(inertia::render("work/show", props! { job => job }))
}
