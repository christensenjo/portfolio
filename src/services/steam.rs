use std::cmp::Reverse;

use laravel::http::client;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use super::cached;
use crate::config::Steam;

const LIBRARY_KEY: &str = "steam.library";
const API_URL: &str = "https://api.steampowered.com/IPlayerService";
const GAME_COUNT: usize = 3;

/// Joel's own rough total, by app, where Steam's count is wrong.
const TOTAL_HOURS: [(u32, f64); 1] = [
    // Elden Ring: Steam counts about half of it.
    (1245620, 3000.0),
];

/// A few games from Joel's Steam library, with his profile for the "/steam" link.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Library {
    pub profile: String,
    /// Whether the games are from the last two weeks, rather than the most played of all time.
    pub recent: bool,
    pub games: Vec<Game>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Game {
    pub id: u32,
    pub name: String,
    pub hours: f64,
    /// Whether `hours` is Joel's rough total rather than Steam's count.
    pub approximate: bool,
    /// Hours in the last two weeks; `None` when the game wasn't played in them.
    pub recent_hours: Option<f64>,
    pub url: String,
    pub image: String,
}

/// The games Joel played lately, his most played while there are none, or `None` when neither can be shown.
pub async fn library(steam: &Steam) -> Option<Library> {
    let (api_key, steam_id) = steam.account()?;

    cached(LIBRARY_KEY, 1.hours(), fetch_library(api_key, steam_id)).await
}

async fn fetch_library(api_key: &str, steam_id: &str) -> Option<Library> {
    let mut games = recently_played(fetch(api_key, "GetRecentlyPlayedGames", &[("steamid", steam_id)]).await?);
    let recent = !games.is_empty();
    if !recent {
        let query = [
            ("steamid", steam_id),
            ("include_appinfo", "1"),
            ("include_played_free_games", "1"),
        ];
        games = most_played(fetch(api_key, "GetOwnedGames", &query).await?);
    }

    (!games.is_empty()).then(|| Library {
        profile: format!("https://steamcommunity.com/profiles/{steam_id}"),
        recent,
        games,
    })
}

// The key goes in a header, since a failed request logs its URL...
async fn fetch(api_key: &str, method: &str, query: &[(&str, &str)]) -> Option<Vec<PlayedGame>> {
    let response = client::get(format!("{API_URL}/{method}/v1/"))
        .query(query)
        .header("x-webapi-key", api_key)
        .accept_json()
        .timeout(3.seconds())
        .await
        .inspect_err(|error| tracing::warn!(%error, method, "couldn't reach Steam"))
        .ok()?;
    if !response.successful() {
        tracing::warn!(
            status = %response.status(),
            method,
            "Steam couldn't serve the request: check STEAM_API_KEY and STEAM_ID",
        );
        return None;
    }

    response
        .json::<Envelope>()
        .inspect_err(|error| tracing::warn!(%error, method, "couldn't read Steam's response"))
        .ok()
        .map(|envelope| envelope.response.games)
}

fn recently_played(mut games: Vec<PlayedGame>) -> Vec<Game> {
    games.retain(|game| game.playtime_2weeks > 0);
    games.sort_by_key(|game| Reverse(game.playtime_2weeks));
    top(games)
}

fn most_played(mut games: Vec<PlayedGame>) -> Vec<Game> {
    games.retain(|game| game.playtime_forever > 0);
    games.sort_by_key(|game| Reverse(game.playtime_forever));
    top(games)
}

fn top(games: Vec<PlayedGame>) -> Vec<Game> {
    games
        .into_iter()
        .filter_map(PlayedGame::into_game)
        .take(GAME_COUNT)
        .collect()
}

#[derive(Deserialize)]
struct Envelope {
    response: PlayedGames,
}

// Steam leaves the list out when it's empty, or when the profile's game details are private...
#[derive(Deserialize)]
struct PlayedGames {
    #[serde(default)]
    games: Vec<PlayedGame>,
}

/// Playtimes are in minutes.
#[derive(Deserialize)]
struct PlayedGame {
    appid: u32,
    name: Option<String>,
    #[serde(default)]
    playtime_forever: u32,
    #[serde(default)]
    playtime_2weeks: u32,
}

impl PlayedGame {
    fn into_game(self) -> Option<Game> {
        let id = self.appid;
        let estimate = TOTAL_HOURS.iter().find(|(app, _)| *app == id).map(|(_, total)| *total);

        Some(Game {
            id,
            name: self.name?,
            hours: estimate.unwrap_or_else(|| hours(self.playtime_forever)),
            approximate: estimate.is_some(),
            recent_hours: (self.playtime_2weeks > 0).then(|| hours(self.playtime_2weeks)),
            url: format!("https://store.steampowered.com/app/{id}/"),
            image: format!("https://cdn.cloudflare.steamstatic.com/steam/apps/{id}/header.jpg"),
        })
    }
}

/// Hours to one decimal.
fn hours(minutes: u32) -> f64 {
    (f64::from(minutes) / 6.0).round() / 10.0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn games(json: &str) -> Vec<PlayedGame> {
        serde_json::from_str::<Envelope>(json)
            .expect("a Steam response")
            .response
            .games
    }

    #[test]
    fn recent_games_are_ranked_by_the_last_two_weeks() {
        let games = recently_played(games(
            r#"{"response":{"total_count":2,"games":[
                {"appid":10,"name":"Old Favourite","playtime_2weeks":30,"playtime_forever":6000,"img_icon_url":"a"},
                {"appid":20,"name":"New Obsession","playtime_2weeks":615,"playtime_forever":700,"img_icon_url":"b"}
            ]}}"#,
        ));

        assert_eq!(
            games[0],
            Game {
                id: 20,
                name: "New Obsession".into(),
                hours: 11.7,
                approximate: false,
                recent_hours: Some(10.3),
                url: "https://store.steampowered.com/app/20/".into(),
                image: "https://cdn.cloudflare.steamstatic.com/steam/apps/20/header.jpg".into(),
            }
        );
        assert_eq!(games[1].name, "Old Favourite");
    }

    #[test]
    fn owned_games_are_ranked_by_total_hours_without_unplayed_ones() {
        let games = most_played(games(
            r#"{"response":{"game_count":5,"games":[
                {"appid":1,"name":"A","playtime_forever":60},
                {"appid":2,"name":"Never Opened","playtime_forever":0},
                {"appid":3,"name":"B","playtime_forever":600},
                {"appid":4,"name":"C","playtime_forever":120},
                {"appid":5,"name":"D","playtime_forever":90}
            ]}}"#,
        ));

        let names: Vec<&str> = games.iter().map(|game| game.name.as_str()).collect();
        assert_eq!(names, ["B", "C", "D"]);
    }

    #[test]
    fn a_wrong_total_is_replaced_by_a_rough_one_but_the_last_two_weeks_stay() {
        let games = recently_played(games(
            r#"{"response":{"total_count":1,"games":[
                {"appid":1245620,"name":"ELDEN RING","playtime_2weeks":240,"playtime_forever":90408}
            ]}}"#,
        ));

        assert_eq!(games[0].hours, 3000.0);
        assert!(games[0].approximate);
        assert_eq!(games[0].recent_hours, Some(4.0));
    }

    #[test]
    fn a_response_without_games_is_empty() {
        assert!(games(r#"{"response":{"total_count":0}}"#).is_empty());
        assert!(games(r#"{"response":{}}"#).is_empty());
    }
}
