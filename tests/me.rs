use laravel::testing::prelude::*;

#[laravel::test]
async fn the_me_page_renders(app: Application) {
    app.get("/me")
        .await
        .assert_ok()
        .assert_inertia()
        .component("me")
        .deferred("default", &["reviews"])
        .deferred("spotify", &["spotify"]);
}

#[laravel::test]
async fn the_me_page_has_its_own_title(app: Application) {
    app.get("/me")
        .await
        .assert_head()
        .title("PLACEHOLDER: /me page title")
        .meta("og:title", "PLACEHOLDER: /me page title");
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
