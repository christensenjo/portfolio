use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel::inertia;

use crate::http::middleware::{ALIAS_HOSTS, HandleInertiaRequests, redirect_alias_hosts};
use crate::routes;
use crate::services::spotify;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_routing(|routing, _| {
            routing.web(routes::web::routes).api(routes::api::routes).health("/up");
        })
        .with_middleware(|middleware, config| {
            let app_host = host_of(&config.app.url).to_owned();

            middleware.trust_hosts(
                [app_host.clone(), format!("*.{app_host}")]
                    .into_iter()
                    .chain(ALIAS_HOSTS.iter().map(|host| (*host).to_owned())),
            );

            middleware.web(|web| {
                web.prepend(redirect_alias_hosts)
                    .append(inertia::middleware(HandleInertiaRequests));
            });
        })
        .with_services(|app| {
            app.social().extend(spotify::PROVIDER, |_| spotify::Accounts);
        })
}

pub fn create() -> Application {
    configure().create()
}

/// The host of a URL, without its scheme, port, or path: `https://example.com:8443/a` is `example.com`.
fn host_of(url: &str) -> &str {
    let authority = url.split_once("://").map_or(url, |(_, rest)| rest);
    let authority = authority.split(['/', '?', '#']).next().unwrap_or_default();

    authority.split(':').next().unwrap_or_default()
}
