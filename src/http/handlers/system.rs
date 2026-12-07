use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn show() -> Page {
    // Already names Joel, so it skips the title template...
    head::merge(Head::new().exact_title("PLACEHOLDER: Joel Christensen design system"));

    inertia::render("system", props! {})
}
