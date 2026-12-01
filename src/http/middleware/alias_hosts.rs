use laravel::http::{Next, middleware};
use laravel::prelude::*;

/// Hosts that serve the site only to send visitors to `APP_URL`, such as the Laravel Cloud vanity domain.
pub const ALIAS_HOSTS: &[&str] = &["joel.laravel.cloud"];

/// Permanently redirect requests for an alias host to the same path on `APP_URL`, so search engines see one site.
#[middleware]
pub async fn redirect_alias_hosts(request: Request, next: Next) -> Response {
    if !ALIAS_HOSTS.contains(&request.host().as_str()) {
        return next.run(request).await;
    }

    let path_and_query = request.uri().path_and_query().map_or("/", |path| path.as_str());
    let app_url = laravel::config().app.url.trim_end_matches('/').to_owned();

    Redirect::to(format!("{app_url}{path_and_query}"))
        .permanent()
        .into_response()
}
