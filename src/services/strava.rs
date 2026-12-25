use laravel::cache;
use laravel::http::client;
use laravel::prelude::*;
use laravel::time::{Dates, Timestamp};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};

use super::cached;
use crate::config::{Strava, StravaCredentials};

const ACCESS_TOKEN_KEY: &str = "strava.access_token";
const REFRESH_TOKEN_KEY: &str = "strava.refresh_token";
const RUNNING_KEY: &str = "strava.running";
const API_URL: &str = "https://www.strava.com/api/v3";
const TOKEN_URL: &str = "https://www.strava.com/oauth/token";
const RUN_COUNT: usize = 4;
const METRES_PER_MILE: f64 = 1609.344;

/// Joel's latest runs, and his totals for the year when his athlete ID is configured.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Running<R = Run> {
    pub profile: Option<String>,
    pub runs: Vec<R>,
    pub year: Option<YearTotals>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Run {
    pub name: String,
    pub miles: f64,
    /// Moving time, such as `42:10` or `1:42:10`.
    pub time: String,
    /// Minutes per mile, such as `8:32`.
    pub pace: String,
    pub started: Timestamp,
    pub url: String,
}

/// A run as /me shows it, dated relative to now.
#[derive(Debug, Serialize)]
pub struct RecentRun {
    #[serde(flatten)]
    pub run: Run,
    pub date: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct YearTotals {
    pub runs: u32,
    pub miles: f64,
}

/// Joel's running, or `None` while it's not connected, can't be read, or has nothing to show.
pub async fn running(strava: &Strava) -> Option<Running<RecentRun>> {
    let credentials = strava.credentials()?;
    let running = cached(
        RUNNING_KEY,
        45.minutes(),
        fetch_running(&credentials, strava.athlete_id()),
    )
    .await?;

    Some(Running {
        profile: running.profile,
        year: running.year,
        runs: running
            .runs
            .into_iter()
            .map(|run| RecentRun {
                date: run.started.for_humans(),
                run,
            })
            .collect(),
    })
}

async fn fetch_running(credentials: &StravaCredentials<'_>, athlete_id: Option<&str>) -> Option<Running> {
    let access_token = access_token(credentials).await?;
    let (activities, stats) = tokio::join!(
        api::<Vec<Activity>>(&access_token, "/athlete/activities", &[("per_page", "5")]),
        async {
            let path = format!("/athletes/{}/stats", athlete_id?);
            api::<Stats>(&access_token, &path, &[]).await
        },
    );

    let runs = recent_runs(activities?);
    let year = stats.and_then(Stats::into_year_totals);

    (!runs.is_empty() || year.is_some()).then(|| Running {
        profile: athlete_id.map(|id| format!("https://www.strava.com/athletes/{id}")),
        runs,
        year,
    })
}

async fn api<T: DeserializeOwned>(access_token: &str, path: &str, query: &[(&str, &str)]) -> Option<T> {
    let response = client::get(format!("{API_URL}{path}"))
        .query(query)
        .token(access_token)
        .accept_json()
        .timeout(3.seconds())
        .await
        .inspect_err(|error| tracing::warn!(%error, path, "couldn't reach Strava"))
        .ok()?;

    match response.status() {
        StatusCode::OK => response
            .json()
            .inspect_err(|error| tracing::warn!(%error, path, "couldn't read Strava's response"))
            .ok(),
        StatusCode::UNAUTHORIZED => {
            tracing::warn!(
                path,
                "Strava refused the access token: STRAVA_REFRESH_TOKEN needs the activity:read scope"
            );
            if let Err(error) = cache::forget(ACCESS_TOKEN_KEY).await {
                tracing::warn!(%error, "couldn't forget Strava's rejected access token");
            }
            None
        }
        status => {
            tracing::warn!(%status, path, "Strava couldn't serve the request");
            None
        }
    }
}

/// An access token for Joel's account, reused for the hours Strava grants it.
async fn access_token(credentials: &StravaCredentials<'_>) -> Option<String> {
    if let Ok(Some(token)) = cache::get::<String>(ACCESS_TOKEN_KEY).await {
        return Some(token);
    }

    // Strava can replace the refresh token, ending the configured one. The newest is kept while the app runs...
    let rotated = cache::get::<String>(REFRESH_TOKEN_KEY).await.ok().flatten();
    let refresh_token = rotated.as_deref().unwrap_or(credentials.refresh_token);

    let response = client::post(TOKEN_URL)
        .accept_json()
        .timeout(3.seconds())
        .form([
            ("client_id", credentials.client_id),
            ("client_secret", credentials.client_secret),
            ("grant_type", "refresh_token"),
            ("refresh_token", refresh_token),
        ])
        .await
        .inspect_err(|error| tracing::warn!(%error, "couldn't reach Strava's token endpoint"))
        .ok()?;
    if !response.successful() {
        tracing::warn!(status = %response.status(), "Strava refused the refresh token: update STRAVA_REFRESH_TOKEN");
        return None;
    }

    let grant: AccessGrant = response.json().ok()?;
    if let Some(rotated) = grant.refresh_token.filter(|rotated| rotated != refresh_token) {
        tracing::warn!("Strava rotated the refresh token: update STRAVA_REFRESH_TOKEN before the app restarts");
        if let Err(error) = cache::put(REFRESH_TOKEN_KEY, &rotated, 365.days()).await {
            tracing::warn!(%error, "couldn't keep Strava's rotated refresh token");
        }
    }

    let lifetime = (grant.expires_in - 60).max(0);
    if let Err(error) = cache::put(ACCESS_TOKEN_KEY, &grant.access_token, lifetime.seconds()).await {
        tracing::warn!(%error, "couldn't cache Strava's access token");
    }

    Some(grant.access_token)
}

// A token with `activity:read_all` also lists activities only Joel can see, which stay off the site...
fn recent_runs(activities: Vec<Activity>) -> Vec<Run> {
    activities
        .into_iter()
        .filter(|activity| activity.is_run() && !activity.is_private() && activity.distance > 0.0)
        .take(RUN_COUNT)
        .map(Activity::into_run)
        .collect()
}

#[derive(Deserialize)]
struct AccessGrant {
    access_token: String,
    expires_in: i64,
    refresh_token: Option<String>,
}

/// Distances are in metres, and times in seconds.
#[derive(Deserialize)]
struct Activity {
    id: u64,
    name: String,
    #[serde(rename = "type")]
    kind: String,
    distance: f64,
    moving_time: u32,
    start_date: Timestamp,
    #[serde(default)]
    private: bool,
    visibility: Option<String>,
}

impl Activity {
    fn is_run(&self) -> bool {
        matches!(self.kind.as_str(), "Run" | "TrailRun" | "VirtualRun")
    }

    fn is_private(&self) -> bool {
        self.private || self.visibility.as_deref() == Some("only_me")
    }

    fn into_run(self) -> Run {
        let seconds_per_mile = f64::from(self.moving_time) / (self.distance / METRES_PER_MILE);

        Run {
            name: self.name,
            miles: miles(self.distance),
            time: clock(self.moving_time),
            pace: clock(seconds_per_mile.round() as u32),
            started: self.start_date,
            url: format!("https://www.strava.com/activities/{}", self.id),
        }
    }
}

#[derive(Deserialize)]
struct Stats {
    ytd_run_totals: Totals,
}

#[derive(Deserialize)]
struct Totals {
    count: u32,
    distance: f64,
}

impl Stats {
    fn into_year_totals(self) -> Option<YearTotals> {
        let Totals { count, distance } = self.ytd_run_totals;

        (count > 0).then(|| YearTotals {
            runs: count,
            miles: miles(distance),
        })
    }
}

/// Miles to one decimal.
fn miles(metres: f64) -> f64 {
    (metres / METRES_PER_MILE * 10.0).round() / 10.0
}

fn clock(seconds: u32) -> String {
    let (hours, minutes, seconds) = (seconds / 3600, seconds / 60 % 60, seconds % 60);

    if hours > 0 {
        format!("{hours}:{minutes:02}:{seconds:02}")
    } else {
        format!("{minutes}:{seconds:02}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn activity(id: u64, kind: &str, extra: &str) -> String {
        format!(
            r#"{{"id":{id},"name":"Activity {id}","type":"{kind}","sport_type":"{kind}","distance":8046.72,
                "moving_time":2560,"elapsed_time":2700,"start_date":"2026-12-20T14:05:00Z"{extra}}}"#
        )
    }

    fn runs(activities: &[String]) -> Vec<Run> {
        let json = format!("[{}]", activities.join(","));

        recent_runs(serde_json::from_str(&json).expect("Strava's activities"))
    }

    fn year_totals(count: u32) -> Option<YearTotals> {
        let json = format!(
            r#"{{"ytd_run_totals":{{"count":{count},"distance":160934.4,"moving_time":1}},"all_run_totals":{{}}}}"#
        );

        serde_json::from_str::<Stats>(&json)
            .expect("Strava's stats")
            .into_year_totals()
    }

    #[test]
    fn a_run_reads_in_miles() {
        assert_eq!(
            runs(&[activity(7, "Run", "")]),
            [Run {
                name: "Activity 7".into(),
                miles: 5.0,
                time: "42:40".into(),
                pace: "8:32".into(),
                started: "2026-12-20T14:05:00Z".parse().expect("a valid timestamp"),
                url: "https://www.strava.com/activities/7".into(),
            }]
        );
    }

    #[test]
    fn other_sports_and_private_runs_are_left_out() {
        let runs = runs(&[
            activity(1, "Ride", ""),
            activity(2, "Run", r#","private":true"#),
            activity(3, "Run", r#","visibility":"only_me""#),
            activity(4, "Run", r#","private":false,"visibility":"everyone""#),
        ]);

        assert_eq!(runs.len(), 1);
        assert_eq!(runs[0].name, "Activity 4");
    }

    #[test]
    fn a_year_without_runs_has_no_totals() {
        assert_eq!(year_totals(12), Some(YearTotals { runs: 12, miles: 100.0 }));
        assert_eq!(year_totals(0), None);
    }

    #[test]
    fn clocks_show_hours_only_when_there_are_some() {
        assert_eq!(clock(65), "1:05");
        assert_eq!(clock(3725), "1:02:05");
    }
}
