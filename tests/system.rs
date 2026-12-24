use laravel::testing::prelude::*;

#[laravel::test]
async fn the_system_page_renders(app: Application) {
    app.get("/system")
        .await
        .assert_ok()
        .assert_inertia()
        .component("system");
}

#[laravel::test]
async fn the_system_page_has_its_own_title(app: Application) {
    app.get("/system")
        .await
        .assert_head()
        .title("design system • Joel Christensen")
        .meta("og:title", "design system • Joel Christensen")
        .meta("og:image", "https://joelchristensen.dev/images/og-image.jpg");
}
