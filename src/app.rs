use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel::head::{Head, OgImage, OgType, TwitterCard};
use laravel::inertia;
use tower_http::compression::{CompressionLayer, CompressionLevel};

use crate::http::middleware::{ALIAS_HOSTS, HandleInertiaRequests, StaticCache, redirect_alias_hosts};
use crate::routes;
use crate::support::spotify;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_routing(|routing, _| {
            routing.web(routes::web::routes).api(routes::api::routes).health("/up");
        })
        .with_middleware(|middleware, config| {
            // Global middleware also wraps the files in public/. Quality 5 keeps Brotli fast enough for pages,
            // which are rendered per request, while still shrinking the app's scripts by about three quarters.
            middleware.prepend(laravel::http::layer(
                CompressionLayer::new().quality(CompressionLevel::Precise(5)),
            ));
            middleware.append(StaticCache);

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
            app.social().extend(spotify::PROVIDER, |_| spotify::Driver);
        })
        .with_head(|head, config| {
            let name = &config.app.name;

            // Open Graph and Twitter titles and descriptions are left to fall back to each page's own...
            head.defaults(
                Head::new()
                    .title(name)
                    .title_template(format!("%s • {name}"))
                    .description(
                        "Full-Stack Software Engineer building primestats.net and more",
                    )
                    .og_type(OgType::Website)
                    .og_site_name(name)
                    .og_image(
                        OgImage::new("/images/og-image.jpg")
                            .size(1200, 630)
                            .alt(
                                "joel christensen's portfolio card: the \"joel\" wordmark, a photo of joel, and the line \"Full Stack Software Engineer - joelchristensen.dev\" on a green background",
                            ),
                    )
                    .twitter_card(TwitterCard::SummaryLargeImage)
                    .twitter_site("@dataSaysJoel")
                    .twitter_creator("@dataSaysJoel"),
            );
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
