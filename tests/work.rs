use laravel::testing::prelude::*;

#[laravel::test]
async fn a_known_job_renders_its_detail_page(app: Application) {
    app.get("/work/voyyance")
        .await
        .assert_ok()
        .assert_inertia()
        .component("work/show")
        .equals("job.slug", "voyyance")
        .equals("job.name", "voyyance")
        .equals("job.role", "cto")
        .equals("job.start", "2024-09")
        .equals("job.end", "2025-09")
        .has("job.stack")
        .has("job.body");
}

#[laravel::test]
async fn an_unknown_job_is_not_found(app: Application) {
    app.get("/work/not-a-job").await.assert_not_found();
}

#[laravel::test]
async fn a_job_page_has_its_own_preview_tags(app: Application) {
    app.get("/work/voyyance")
        .await
        .assert_head()
        .title("cto @ voyyance | Joel Christensen")
        .meta("og:title", "cto @ voyyance | Joel Christensen")
        .meta("twitter:title", "cto @ voyyance | Joel Christensen")
        .has("description")
        .has("og:description")
        .meta("og:image", "https://joelchristensen.dev/images/og-image.jpg");
}

#[laravel::test]
async fn a_current_job_has_no_end_date(app: Application) {
    app.get("/work/duncd-on")
        .await
        .assert_ok()
        .assert_inertia()
        .equals("job.end", serde_json::Value::Null)
        .equals("job.letter", false);
}
