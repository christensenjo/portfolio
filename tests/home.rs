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
async fn unknown_pages_return_not_found(app: Application) {
    app.get("/does-not-exist").await.assert_not_found();
}
