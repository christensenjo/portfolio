use laravel::http::client;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use super::cached;
use crate::config::Basketball;

const GAMES_KEY: &str = "jazz.games";
// ESPN's league scoreboard only covers one day; the team's schedule has the latest result and the next game...
const SCHEDULE_URL: &str = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/utah/schedule";
const TEAM: &str = "UTAH";

/// The Jazz game being played or played last, and the one coming up.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Games {
    pub latest: Option<Game>,
    pub next: Option<Game>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Game {
    pub opponent: String,
    pub home: bool,
    /// Tip-off, in ISO 8601.
    pub date: String,
    pub live: bool,
    /// `None` before tip-off.
    pub score: Option<Score>,
    pub url: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Score {
    pub jazz: String,
    pub opponent: String,
}

/// The Jazz's games, or `None` while the feed is off, can't be read, or has none.
pub async fn games(basketball: &Basketball) -> Option<Games> {
    if !basketball.shows_games() {
        return None;
    }

    cached(GAMES_KEY, 15.minutes(), fetch()).await
}

async fn fetch() -> Option<Games> {
    let response = client::get(SCHEDULE_URL)
        .accept_json()
        .timeout(3.seconds())
        .await
        .inspect_err(|error| tracing::warn!(%error, "couldn't reach ESPN"))
        .ok()?;
    if !response.successful() {
        tracing::warn!(status = %response.status(), "ESPN couldn't serve the Jazz schedule");
        return None;
    }

    response
        .json::<Schedule>()
        .inspect_err(|error| tracing::warn!(%error, "couldn't read ESPN's Jazz schedule"))
        .ok()?
        .into_games()
}

/// Events are in date order.
#[derive(Deserialize)]
struct Schedule {
    #[serde(default)]
    events: Vec<Event>,
}

impl Schedule {
    fn into_games(self) -> Option<Games> {
        let (started, upcoming): (Vec<_>, Vec<_>) = self
            .events
            .into_iter()
            .filter_map(Event::into_game)
            .partition(|game| game.score.is_some());
        let games = Games {
            latest: started.into_iter().next_back(),
            next: upcoming.into_iter().next(),
        };

        (games.latest.is_some() || games.next.is_some()).then_some(games)
    }
}

#[derive(Deserialize)]
struct Event {
    id: String,
    date: String,
    competitions: Vec<Competition>,
}

#[derive(Deserialize)]
struct Competition {
    competitors: Vec<Competitor>,
    status: Status,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Competitor {
    home_away: String,
    team: Team,
    score: Option<Points>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Team {
    abbreviation: String,
    short_display_name: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Points {
    display_value: String,
}

#[derive(Deserialize)]
struct Status {
    #[serde(rename = "type")]
    kind: StatusKind,
}

#[derive(Deserialize)]
struct StatusKind {
    /// `pre`, `in` or `post`.
    state: String,
}

impl Event {
    fn into_game(self) -> Option<Game> {
        let Competition { competitors, status } = self.competitions.into_iter().next()?;
        let (jazz, others): (Vec<_>, Vec<_>) = competitors
            .into_iter()
            .partition(|competitor| competitor.team.abbreviation == TEAM);
        let (jazz, opponent) = (jazz.into_iter().next()?, others.into_iter().next()?);

        // A postponed game is over without ever having a score, so it's neither a result nor coming up...
        let score = match status.kind.state.as_str() {
            "pre" => None,
            _ => Some(Score {
                jazz: jazz.score?.display_value,
                opponent: opponent.score?.display_value,
            }),
        };

        Some(Game {
            opponent: opponent.team.short_display_name,
            home: jazz.home_away == "home",
            date: self.date,
            live: status.kind.state == "in",
            score,
            url: format!("https://www.espn.com/nba/game/_/gameId/{}", self.id),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn event(day: u32, state: &str, scores: Option<(u32, u32)>) -> String {
        let score = |points: u32| format!(r#","score":{{"value":{points},"displayValue":"{points}"}}"#);
        let (jazz, grizzlies) = scores.map_or_else(Default::default, |(jazz, them)| (score(jazz), score(them)));

        format!(
            r#"{{"id":"{day}","date":"2026-12-{day}T02:00Z","competitions":[{{
                "competitors":[
                    {{"homeAway":"home","team":{{"abbreviation":"MEM","shortDisplayName":"Grizzlies"}}{grizzlies}}},
                    {{"homeAway":"away","team":{{"abbreviation":"UTAH","shortDisplayName":"Jazz"}}{jazz}}}
                ],
                "status":{{"type":{{"state":"{state}"}}}}
            }}]}}"#
        )
    }

    fn games(events: &[String]) -> Option<Games> {
        let json = format!(r#"{{"events":[{}]}}"#, events.join(","));

        serde_json::from_str::<Schedule>(&json)
            .expect("ESPN's schedule")
            .into_games()
    }

    #[test]
    fn it_finds_the_latest_result_and_the_next_game() {
        let games = games(&[
            event(20, "post", Some((101, 99))),
            event(22, "post", Some((110, 123))),
            event(26, "pre", None),
            event(28, "pre", None),
        ])
        .expect("games");

        assert_eq!(
            games.latest,
            Some(Game {
                opponent: "Grizzlies".into(),
                home: false,
                date: "2026-12-22T02:00Z".into(),
                live: false,
                score: Some(Score {
                    jazz: "110".into(),
                    opponent: "123".into(),
                }),
                url: "https://www.espn.com/nba/game/_/gameId/22".into(),
            })
        );
        assert_eq!(games.next.map(|game| game.date).as_deref(), Some("2026-12-26T02:00Z"));
    }

    #[test]
    fn a_game_in_progress_is_the_latest() {
        let games = games(&[event(20, "post", Some((101, 99))), event(24, "in", Some((40, 38)))]).expect("games");

        assert!(games.latest.is_some_and(|game| game.live));
        assert_eq!(games.next, None);
    }

    #[test]
    fn postponed_games_are_left_out() {
        assert_eq!(games(&[event(20, "post", None)]), None);
    }
}
