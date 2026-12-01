use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, _request: &Request) -> laravel::Result<Props> {
        let config = laravel::config();

        Ok(props! {
            name => config.app.name.clone(),
            appUrl => config.app.url.to_string().trim_end_matches('/').to_string(),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
