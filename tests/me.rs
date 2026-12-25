use laravel::testing::prelude::*;

#[laravel::test]
async fn the_me_page_renders(app: Application) {
    app.get("/me")
        .await
        .assert_ok()
        .assert_inertia()
        .component("me")
        .deferred("default", &["reviews"])
        .deferred("spotify", &["spotify"])
        .deferred("books", &["books"])
        .deferred("games", &["games"])
        .deferred("running", &["running"])
        .deferred("jazz", &["jazz"]);
}

#[laravel::test]
async fn the_me_page_has_its_own_title(app: Application) {
    app.get("/me")
        .await
        .assert_head()
        .title("about • Joel Christensen")
        .meta("og:title", "about • Joel Christensen");
}
