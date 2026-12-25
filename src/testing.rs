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
        ("BASKETBALL_NBA_FEED", "false"),
        ("CACHE_STORE", "memory"),
        ("GOODREADS_SHELF", ""),
        ("GOODREADS_USER_ID", ""),
        ("INERTIA_SSR", "false"),
        ("LETTERBOXD_REVIEWS", "false"),
        ("OTEL_SDK_DISABLED", "true"),
        ("QUEUE_CONNECTION", "sync"),
        ("SESSION_DRIVER", "memory"),
        ("SPOTIFY_CONNECT_SECRET", ""),
        ("SPOTIFY_REFRESH_TOKEN", ""),
        ("STEAM_API_KEY", ""),
        ("STEAM_ID", ""),
        ("STRAVA_ATHLETE_ID", ""),
        ("STRAVA_CLIENT_ID", ""),
        ("STRAVA_CLIENT_SECRET", ""),
        ("STRAVA_REFRESH_TOKEN", ""),
    ])
}
