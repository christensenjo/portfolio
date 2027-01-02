use laravel::testing::prelude::*;

#[laravel::test]
async fn the_home_page_renders(app: Application) {
    app.get("/").await.assert_ok();
}

#[laravel::test]
async fn the_health_check_responds(app: Application) {
    app.get("/up").await.assert_ok();
}

#[laravel::test]
async fn pages_are_compressed_and_public_files_cached(app: Application) {
    let page = app.get("/").header("accept-encoding", "br").await;
    page.assert_ok().assert_header("content-encoding", "br");
    page.assert_header_missing("cache-control");
    app.get("/system")
        .header("accept-encoding", "gzip")
        .await
        .assert_header("content-encoding", "gzip");
    app.get("/robots.txt")
        .await
        .assert_ok()
        .assert_header("cache-control", "public, max-age=86400");
}

#[laravel::test]
async fn unknown_pages_return_not_found(app: Application) {
    app.get("/does-not-exist").await.assert_not_found();
}

#[laravel::test]
async fn the_vanity_domain_redirects_to_the_app_url(app: Application) {
    app.get("https://joel.laravel.cloud/?ref=old")
        .await
        .assert_status(301)
        .assert_redirect_to("https://joelchristensen.dev/?ref=old");
}

#[laravel::test]
async fn the_app_url_host_is_not_redirected(app: Application) {
    app.get("https://joelchristensen.dev/").await.assert_ok();
}

#[laravel::test]
async fn the_home_page_keeps_the_site_preview_tags(app: Application) {
    app.get("/")
        .await
        .assert_head()
        .title("Joel Christensen")
        .meta("og:title", "Joel Christensen")
        .meta("og:site_name", "Joel Christensen")
        .meta("twitter:card", "summary_large_image")
        .meta("og:image", "https://joelchristensen.dev/images/og-image.jpg");
}

#[laravel::test]
async fn the_home_page_lists_jobs_from_content(app: Application) {
    app.get("/")
        .await
        .assert_inertia()
        .component("home")
        .has_count("jobs", 5)
        .first("jobs", |job| {
            job.equals("slug", "duncd-on").equals("name", "dunc'd on").etc()
        });
}

#[laravel::test]
async fn the_root_view_inlines_the_theme_script(app: Application) {
    app.get("/").await.assert_ok().assert_see("prefers-color-scheme: dark");
}

#[laravel::test]
async fn the_home_page_leaves_media_to_the_me_page(app: Application) {
    app.get("/")
        .await
        .assert_inertia()
        .component("home")
        .missing("reviews")
        .missing("spotify");
}
