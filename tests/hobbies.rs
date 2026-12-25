use laravel::http::client::{self, HttpFake};
use laravel::inertia::AssertablePage;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
use serde_json::Value;

const HOBBY_PROPS: [&str; 4] = ["books", "games", "running", "jazz"];

const GOODREADS_URL: &str = "https://www.goodreads.com/review/custom_widget/42*";
const RECENT_GAMES_URL: &str = "https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/*";
const OWNED_GAMES_URL: &str = "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/*";
const STRAVA_TOKEN_URL: &str = "https://www.strava.com/oauth/token";
const ACTIVITIES_URL: &str = "https://www.strava.com/api/v3/athlete/activities*";
const STATS_URL: &str = "https://www.strava.com/api/v3/athletes/9/stats";
const JAZZ_URL: &str = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/utah/schedule";

fn connected() -> Application {
    app::testing::configure()
        .with_envs([
            ("BASKETBALL_NBA_FEED", "true"),
            ("GOODREADS_USER_ID", "42"),
            ("STEAM_API_KEY", "steam-key"),
            ("STEAM_ID", "7656"),
            ("STRAVA_ATHLETE_ID", "9"),
            ("STRAVA_CLIENT_ID", "strava-id"),
            ("STRAVA_CLIENT_SECRET", "strava-secret"),
            ("STRAVA_REFRESH_TOKEN", "refresh-token"),
        ])
        .create()
}

fn shelf(titles: &[&str]) -> String {
    let books: String = titles
        .iter()
        .map(|title| {
            format!(
                r##"<div class=\"gr_custom_each_container_1\"><div class=\"gr_custom_title_1\"><a href=\"https://www.goodreads.com/review/show/1?utm_medium=api\">{title}<\/a><\/div><div class=\"gr_custom_author_1\">by <a href=\"#\">An Author<\/a><\/div><\/div>"##
            )
        })
        .collect();

    format!(r#"var widget_code = '<div class=\"gr_custom_container_1\">{books}<\/div>'"#)
}

fn strava_token(refresh_token: &str) -> Value {
    json!({
        "token_type": "Bearer",
        "access_token": "access-token",
        "expires_in": 21600,
        "refresh_token": refresh_token,
    })
}

fn recent_games() -> Value {
    json!({ "response": { "total_count": 1, "games": [
        { "appid": 20, "name": "A Game", "playtime_2weeks": 90, "playtime_forever": 600 },
    ] } })
}

fn activities() -> Value {
    json!([{
        "id": 7,
        "name": "Morning Run",
        "type": "Run",
        "distance": 8046.72,
        "moving_time": 2560,
        "start_date": "2026-12-20T14:05:00Z",
    }])
}

fn schedule() -> Value {
    json!({ "events": [{
        "id": "1",
        "date": "2026-12-26T22:00Z",
        "competitions": [{
            "competitors": [
                { "homeAway": "home", "team": { "abbreviation": "UTAH", "shortDisplayName": "Jazz" } },
                { "homeAway": "away", "team": { "abbreviation": "IND", "shortDisplayName": "Pacers" } },
            ],
            "status": { "type": { "state": "pre" } },
        }],
    }] })
}

/// Every third party answering well, unless a test overrides one of them.
fn third_parties(url: &str, response: impl Into<client::FakeHandler>) -> HttpFake {
    let answers: [(&str, client::FakeHandler); 6] = [
        (GOODREADS_URL, shelf(&["The Hobbit"]).into()),
        (RECENT_GAMES_URL, recent_games().into()),
        (STRAVA_TOKEN_URL, strava_token("refresh-token").into()),
        (ACTIVITIES_URL, activities().into()),
        (
            STATS_URL,
            json!({ "ytd_run_totals": { "count": 12, "distance": 160_934.4 } }).into(),
        ),
        (JAZZ_URL, schedule().into()),
    ];

    answers
        .into_iter()
        .filter(|(answered, _)| *answered != url)
        .fold(client::fake().with(url, response), |http, (url, answer)| {
            http.with(url, answer)
        })
        .prevent_stray_requests()
}

fn all_well() -> HttpFake {
    third_parties(JAZZ_URL, schedule())
}

fn token_refreshes(http: &HttpFake) -> usize {
    http.sent()
        .iter()
        .filter(|request| request.url() == STRAVA_TOKEN_URL)
        .count()
}

async fn me_page(app: &Application) -> AssertablePage {
    app.get("/me")
        .await
        .assert_ok()
        .assert_inertia()
        .load_deferred_props()
        .await
}

#[laravel::test]
async fn hobbies_are_null_and_nothing_is_fetched_without_keys(app: Application) {
    let http = client::fake();

    let page = me_page(&app).await;
    for prop in HOBBY_PROPS {
        page.equals(prop, Value::Null);
    }

    http.assert_nothing_sent();
}

#[laravel::test(app = connected)]
async fn hobbies_load_after_the_first_render(app: Application) {
    let http = all_well();

    let page = app.get("/me").await.assert_inertia();
    for prop in HOBBY_PROPS {
        page.missing(prop);
    }

    http.assert_nothing_sent();
}

#[laravel::test(app = connected)]
async fn the_me_page_shows_joels_hobbies(app: Application) {
    let http = all_well();
    app.travel_to("2026-12-22T15:00:00Z".parse::<Timestamp>().expect("a valid timestamp"));

    me_page(&app)
        .await
        .equals("books.name", "currently-reading")
        .equals("books.profile", "https://www.goodreads.com/user/show/42")
        .equals("books.books.0.title", "The Hobbit")
        .equals("games.recent", true)
        .equals("games.games.0.name", "A Game")
        .equals("games.games.0.hours", 10.0)
        .equals("games.games.0.recent_hours", 1.5)
        .equals("running.profile", "https://www.strava.com/athletes/9")
        .equals("running.year", json!({ "runs": 12, "miles": 100.0 }))
        .equals("running.runs.0.name", "Morning Run")
        .equals("running.runs.0.pace", "8:32")
        .equals("running.runs.0.date", "2 days ago")
        .equals("jazz.next.opponent", "Pacers")
        .equals("jazz.latest", Value::Null);

    http.assert_sent(|request| {
        request.url().contains("GetRecentlyPlayedGames") && request.has_header("x-webapi-key", "steam-key")
    });
    http.assert_not_sent(|request| request.url().contains("steam-key"));
    http.assert_sent(|request| {
        request.url().contains("/athlete/activities") && request.has_header("authorization", "Bearer access-token")
    });
}

#[laravel::test(app = connected)]
async fn hobbies_are_cached(app: Application) {
    let http = all_well();

    me_page(&app).await;
    let sent = http.sent().len();
    app.travel(10.minutes());
    me_page(&app).await;

    http.assert_sent_count(sent);
}

#[laravel::test(app = connected)]
async fn hobbies_are_null_when_third_parties_are_down(app: Application) {
    let http = client::fake().with("*", 503);

    for _ in 0..2 {
        let page = me_page(&app).await;
        for prop in HOBBY_PROPS {
            page.equals(prop, Value::Null);
        }
    }

    // One request each: the failures are cached too...
    http.assert_sent_count(4);
}

#[laravel::test(app = connected)]
async fn recent_reads_show_while_nothing_is_being_read(app: Application) {
    let _http = third_parties(
        GOODREADS_URL,
        client::sequence().push(shelf(&[])).push(shelf(&["Dune"])),
    );

    me_page(&app)
        .await
        .equals("books.name", "read")
        .equals("books.books.0.title", "Dune");
}

#[laravel::test(app = connected)]
async fn the_most_played_games_show_when_none_were_played_lately(app: Application) {
    let _http = third_parties(RECENT_GAMES_URL, json!({ "response": { "total_count": 0 } })).with(
        OWNED_GAMES_URL,
        json!({ "response": { "games": [{ "appid": 30, "name": "A Classic", "playtime_forever": 6000 }] } }),
    );

    me_page(&app)
        .await
        .equals("games.recent", false)
        .equals("games.games.0.name", "A Classic")
        .equals("games.games.0.recent_hours", Value::Null);
}

#[laravel::test(app = connected)]
async fn runs_show_without_the_years_totals(app: Application) {
    let _http = third_parties(STATS_URL, 503);

    me_page(&app)
        .await
        .has_count("running.runs", 1)
        .equals("running.year", Value::Null);
}

#[laravel::test(app = connected)]
async fn strava_access_tokens_are_reused_until_they_expire(app: Application) {
    let http = all_well();

    me_page(&app).await;
    app.travel(1.hours());
    me_page(&app).await;
    assert_eq!(token_refreshes(&http), 1);

    app.travel(6.hours());
    me_page(&app).await;
    assert_eq!(token_refreshes(&http), 2);
}

#[laravel::test(app = connected)]
async fn a_rotated_strava_refresh_token_replaces_the_configured_one(app: Application) {
    let http = third_parties(STRAVA_TOKEN_URL, strava_token("rotated-token"));

    me_page(&app).await;
    app.travel(7.hours());
    me_page(&app).await;

    http.assert_sent(|request| {
        request.url() == STRAVA_TOKEN_URL && String::from_utf8_lossy(request.body()).contains("rotated-token")
    });
}
