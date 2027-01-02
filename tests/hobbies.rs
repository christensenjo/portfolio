use laravel::http::client::{self, HttpFake};
use laravel::inertia::AssertablePage;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
use serde_json::Value;

const HOBBY_PROPS: [&str; 2] = ["games", "jazz"];

const RECENT_GAMES_URL: &str = "https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/*";
const OWNED_GAMES_URL: &str = "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/*";
const JAZZ_URL: &str = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/utah/schedule";

fn connected() -> Application {
    app::testing::configure()
        .with_envs([
            ("BASKETBALL_NBA_FEED", "true"),
            ("STEAM_API_KEY", "steam-key"),
            ("STEAM_ID", "7656"),
        ])
        .create()
}

fn recent_games() -> Value {
    json!({ "response": { "total_count": 1, "games": [
        { "appid": 20, "name": "A Game", "playtime_2weeks": 90, "playtime_forever": 600 },
    ] } })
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
    let answers: [(&str, client::FakeHandler); 2] =
        [(RECENT_GAMES_URL, recent_games().into()), (JAZZ_URL, schedule().into())];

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
        .equals("games.recent", true)
        .equals("games.games.0.name", "A Game")
        .equals("games.games.0.hours", 10.0)
        .equals("games.games.0.approximate", false)
        .equals("games.games.0.recent_hours", 1.5)
        .equals("jazz.next.opponent", "Pacers")
        .equals("jazz.latest", Value::Null);

    http.assert_sent(|request| {
        request.url().contains("GetRecentlyPlayedGames") && request.has_header("x-webapi-key", "steam-key")
    });
    http.assert_not_sent(|request| request.url().contains("steam-key"));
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
    http.assert_sent_count(2);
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
