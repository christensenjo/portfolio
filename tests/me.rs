use laravel::testing::prelude::*;
use serde_json::Value;

#[laravel::test]
async fn the_me_page_renders(app: Application) {
    app.get("/me").await.assert_ok().assert_inertia().component("me");
}

#[laravel::test]
async fn feeds_that_are_off_come_with_the_page_instead_of_after_it(app: Application) {
    let page = app.get("/me").await.assert_inertia();
    page.has_count("reviews", 0);
    for (group, prop) in [
        ("default", "reviews"),
        ("spotify", "spotify"),
        ("games", "games"),
        ("jazz", "jazz"),
    ] {
        page.deferred(group, &[]);
        if prop != "reviews" {
            page.equals(prop, Value::Null);
        }
    }
}

#[laravel::test]
async fn the_me_page_has_its_own_title(app: Application) {
    app.get("/me")
        .await
        .assert_head()
        .title("about • Joel Christensen")
        .meta("og:title", "about • Joel Christensen");
}
