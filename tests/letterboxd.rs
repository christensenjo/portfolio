use laravel::http::client::{self, HttpFake};
use laravel::inertia::AssertablePage;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
use serde_json::Value;

const FEED_URL: &str = "https://letterboxd.com/joelbc/rss/";

fn item(guid: &str, title: &str, year: &str, rating: Option<&str>, published: &str, description: &str) -> String {
    let rating = rating.map_or_else(String::new, |rating| {
        format!("<letterboxd:memberRating>{rating}</letterboxd:memberRating>")
    });

    format!(
        r#"<item>
            <title>{title}, {year}</title>
            <link>https://letterboxd.com/joelbc/film/{guid}/</link>
            <guid isPermaLink="false">{guid}</guid>
            <pubDate>{published}</pubDate>
            <letterboxd:watchedDate>2026-11-28</letterboxd:watchedDate>
            <letterboxd:filmTitle>{title}</letterboxd:filmTitle>
            <letterboxd:filmYear>{year}</letterboxd:filmYear>
            {rating}
            <description><![CDATA[ {description} ]]></description>
        </item>"#
    )
}

fn feed(items: &[String]) -> String {
    format!(
        r#"<?xml version='1.0' encoding='utf-8'?>
        <rss version="2.0" xmlns:letterboxd="https://letterboxd.com" xmlns:dc="http://purl.org/dc/elements/1.1/">
            <channel>
                <title>Letterboxd - Joel Christensen</title>
                {}
            </channel>
        </rss>"#,
        items.join("\n")
    )
}

fn joels_feed() -> String {
    feed(&[
        item(
            "letterboxd-review-1",
            "Arrival",
            "2016",
            Some("4.5"),
            "Sun, 29 Nov 2026 21:07:54 +1300",
            r#"<p><img src="https://a.ltrbxd.com/poster.jpg"/></p> <p>I enjoyed this a lot more on my second watch.</p>"#,
        ),
        item(
            "letterboxd-watch-2",
            "Heat",
            "1995",
            Some("4.0"),
            "Sat, 28 Nov 2026 10:00:00 +1300",
            r#"<p><img src="https://a.ltrbxd.com/poster.jpg"/></p> <p>Watched on Saturday November 28, 2026.</p>"#,
        ),
        item(
            "letterboxd-review-3",
            "Eyes Wide Shut",
            "1999",
            Some("3.0"),
            "Mon, 16 Nov 2026 18:44:42 +1300",
            r#"<p><img src="https://a.ltrbxd.com/poster.jpg"/></p> <p><em>This review may contain spoilers.</em></p> <p>Kubrick&#039;s final movie &amp; a <b>big</b> deal.</p><p>Second&nbsp;paragraph, Q&A&#0;.</p>"#,
        ),
        item(
            "letterboxd-review-4",
            "Dune",
            "2021",
            None,
            "Sun, 1 Nov 2026 17:32:35 +1300",
            r#"<p>Amazing.</p>"#,
        ),
        item(
            "letterboxd-review-5",
            "Scream",
            "1996",
            Some("3.0"),
            "Sun, 25 Oct 2026 18:01:21 +1300",
            r#"<p>Fun.</p>"#,
        ),
    ])
}

fn with_reviews() -> Application {
    app::testing::configure()
        .with_envs([("LETTERBOXD_REVIEWS", "true")])
        .create()
}

fn letterboxd(response: impl Into<client::FakeHandler>) -> HttpFake {
    client::fake().with(FEED_URL, response).prevent_stray_requests()
}

async fn me_page(app: &Application) -> AssertablePage {
    app.get("/me")
        .await
        .assert_ok()
        .assert_inertia()
        .load_deferred_props()
        .await
}

fn now() -> Timestamp {
    "2026-12-01T12:00:00Z".parse().expect("a valid timestamp")
}

#[laravel::test(app = with_reviews)]
async fn reviews_load_after_the_first_render(app: Application) {
    let http = letterboxd(joels_feed());

    app.get("/me")
        .await
        .assert_inertia()
        .missing("reviews")
        .deferred("default", &["reviews"]);

    http.assert_nothing_sent();
}

#[laravel::test(app = with_reviews)]
async fn the_me_page_shows_the_three_latest_reviews(app: Application) {
    let _http = letterboxd(joels_feed());
    app.travel_to(now());

    me_page(&app)
        .await
        .has_count("reviews", 3)
        .first("reviews", |review| {
            review
                .equals("title", "Arrival")
                .equals("year", 2016)
                .equals("rating", 4.5)
                .equals("text", "I enjoyed this a lot more on my second watch.")
                .equals("url", "https://letterboxd.com/joelbc/film/letterboxd-review-1/")
                .equals("published", "2026-11-29T08:07:54Z")
                .equals("date", "2 days ago")
        })
        .equals("reviews.1.title", "Eyes Wide Shut")
        .equals("reviews.2.title", "Dune");
}

#[laravel::test(app = with_reviews)]
async fn review_text_is_plain_text_without_the_spoiler_notice(app: Application) {
    let _http = letterboxd(joels_feed());

    me_page(&app).await.equals(
        "reviews.1.text",
        "Kubrick's final movie & a big deal. Second paragraph, Q&A.",
    );
}

#[laravel::test(app = with_reviews)]
async fn unrated_reviews_have_no_rating(app: Application) {
    let _http = letterboxd(joels_feed());

    me_page(&app).await.equals("reviews.2.rating", Value::Null);
}

#[laravel::test(app = with_reviews)]
async fn the_feed_is_cached_for_hours(app: Application) {
    let http = letterboxd(joels_feed());

    me_page(&app).await;
    app.travel(5.hours());
    me_page(&app).await.has_count("reviews", 3);
    http.assert_sent_count(1);

    app.travel(2.hours());
    me_page(&app).await;
    http.assert_sent_count(2);
}

#[laravel::test(app = with_reviews)]
async fn relative_dates_stay_current_while_the_feed_is_cached(app: Application) {
    let _http = letterboxd(joels_feed());
    app.travel_to(now());

    me_page(&app).await;
    app.travel(1.days());

    me_page(&app).await.equals("reviews.0.date", "3 days ago");
}

#[laravel::test(app = with_reviews)]
async fn reviews_are_hidden_when_letterboxd_is_down(app: Application) {
    let _http = letterboxd(503);

    me_page(&app).await.has_count("reviews", 0);
}

#[laravel::test(app = with_reviews)]
async fn reviews_are_hidden_when_letterboxd_is_unreachable(app: Application) {
    let _http = letterboxd(client::failed_connection());

    me_page(&app).await.has_count("reviews", 0);
}

#[laravel::test(app = with_reviews)]
async fn reviews_are_hidden_when_the_feed_is_not_xml(app: Application) {
    let _http = letterboxd("<html>Something went wrong</html");

    me_page(&app).await.has_count("reviews", 0);
}

#[laravel::test(app = with_reviews)]
async fn reviews_are_hidden_when_the_feed_is_empty(app: Application) {
    let _http = letterboxd(feed(&[]));

    me_page(&app).await.has_count("reviews", 0);
}

#[laravel::test(app = with_reviews)]
async fn a_failed_feed_is_retried_after_a_few_minutes(app: Application) {
    let http = letterboxd(client::sequence().push(503).push(joels_feed()));

    me_page(&app).await.has_count("reviews", 0);
    me_page(&app).await.has_count("reviews", 0);
    http.assert_sent_count(1);

    app.travel(11.minutes());
    me_page(&app).await.has_count("reviews", 3);
    http.assert_sent_count(2);
}

#[laravel::test]
async fn the_feed_is_skipped_when_reviews_are_off(app: Application) {
    let http = client::fake();

    me_page(&app).await.has_count("reviews", 0);

    http.assert_nothing_sent();
}
