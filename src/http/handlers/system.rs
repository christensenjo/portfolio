use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn show() -> Page {
    // The title already names Joel, so it skips the "| Joel Christensen" template.
    head::merge(Head::new().exact_title("PLACEHOLDER: Joel Christensen design system"));

    inertia::render("system", props! {})
}
