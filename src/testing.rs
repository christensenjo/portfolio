use laravel::Application;
use laravel::foundation::ApplicationBuilder;

/// Create a fresh application for tests, reading `.env.testing` or `.env` with the overrides below.
pub fn create() -> Application {
    configure().create()
}

pub fn configure() -> ApplicationBuilder {
    crate::configure().for_testing(env!("CARGO_MANIFEST_DIR")).with_envs([
        ("APP_NAME", "Joel Christensen"),
        ("APP_ENV", "testing"),
        ("APP_DEBUG", "true"),
        ("APP_URL", "https://joelchristensen.dev"),
        ("CACHE_STORE", "memory"),
        ("INERTIA_SSR", "false"),
        ("OTEL_SDK_DISABLED", "true"),
        ("QUEUE_CONNECTION", "sync"),
        ("LETTERBOXD_REVIEWS", "false"),
        ("SESSION_DRIVER", "memory"),
        ("SPOTIFY_CONNECT_SECRET", ""),
        ("SPOTIFY_REFRESH_TOKEN", ""),
    ])
}
