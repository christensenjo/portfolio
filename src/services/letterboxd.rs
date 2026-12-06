use laravel::cache;
use laravel::http::client;
use laravel::prelude::*;
use laravel::time::{Dates, Timestamp, fmt::rfc2822};
use roxmltree::{Document, Node};
use serde::{Deserialize, Serialize};

use crate::config::Letterboxd;

const REVIEWS_KEY: &str = "letterboxd.reviews";
const NAMESPACE: &str = "https://letterboxd.com";
const REVIEW_COUNT: usize = 3;
const SPOILER_NOTICE: &str = "This review may contain spoilers.";

/// A review from Joel's Letterboxd feed, with its text as plain text.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Review {
    pub title: String,
    pub year: Option<u16>,
    /// Stars out of five, in halves; `None` when Joel didn't rate the film.
    pub rating: Option<f64>,
    pub text: String,
    pub url: String,
    pub published: Timestamp,
}

/// A review as the homepage shows it, dated relative to now.
#[derive(Debug, Serialize)]
pub struct RecentReview {
    #[serde(flatten)]
    pub review: Review,
    pub date: String,
}

/// Joel's latest reviews, newest first, or none when the feed is off or can't be read.
pub async fn recent_reviews(letterboxd: &Letterboxd) -> Vec<RecentReview> {
    let Some(feed_url) = letterboxd.feed_url() else {
        return Vec::new();
    };

    cached_reviews(&feed_url)
        .await
        .into_iter()
        .map(|review| RecentReview {
            date: review.published.for_humans(),
            review,
        })
        .collect()
}

// A failed fetch is cached too, but briefly, so an outage doesn't stall every page view on the feed...
async fn cached_reviews(feed_url: &str) -> Vec<Review> {
    if let Ok(Some(reviews)) = cache::get::<Vec<Review>>(REVIEWS_KEY).await {
        return reviews;
    }

    let (reviews, lifetime) = match fetch(feed_url).await {
        Some(reviews) => (reviews, 6.hours()),
        None => (Vec::new(), 10.minutes()),
    };
    if let Err(error) = cache::put(REVIEWS_KEY, &reviews, lifetime).await {
        tracing::warn!(%error, "couldn't cache Letterboxd's reviews");
    }

    reviews
}

async fn fetch(feed_url: &str) -> Option<Vec<Review>> {
    let response = client::get(feed_url)
        .timeout(3.seconds())
        .await
        .inspect_err(|error| tracing::warn!(%error, "couldn't reach Letterboxd"))
        .ok()?;
    if !response.successful() {
        tracing::warn!(status = %response.status(), "Letterboxd couldn't serve the feed");
        return None;
    }

    parse(&response.text())
}

fn parse(feed: &str) -> Option<Vec<Review>> {
    let document = Document::parse(feed)
        .inspect_err(|error| tracing::warn!(%error, "Letterboxd's feed isn't valid XML"))
        .ok()?;

    Some(
        document
            .descendants()
            .filter(|node| node.has_tag_name("item"))
            .filter_map(review)
            .take(REVIEW_COUNT)
            .collect(),
    )
}

// Diary entries without text share the feed with reviews; only reviews have a `letterboxd-review-` guid...
fn review(item: Node) -> Option<Review> {
    if !child_text(item, "guid")?.starts_with("letterboxd-review-") {
        return None;
    }

    Some(Review {
        title: letterboxd_text(item, "filmTitle")?.to_owned(),
        year: letterboxd_text(item, "filmYear").and_then(|year| year.parse().ok()),
        rating: letterboxd_text(item, "memberRating").and_then(|rating| rating.parse().ok()),
        text: plain_text(child_text(item, "description")?),
        url: child_text(item, "link")?.to_owned(),
        published: rfc2822::parse(child_text(item, "pubDate")?).ok()?.timestamp(),
    })
}

fn child_text<'a>(item: Node<'a, '_>, name: &str) -> Option<&'a str> {
    item.children()
        .find(|child| child.tag_name().namespace().is_none() && child.has_tag_name(name))?
        .text()
        .map(str::trim)
}

fn letterboxd_text<'a>(item: Node<'a, '_>, name: &str) -> Option<&'a str> {
    item.children()
        .find(|child| child.has_tag_name((NAMESPACE, name)))?
        .text()
        .map(str::trim)
}

/// The review's HTML as one line of text: tags and the spoiler notice dropped, entities decoded.
fn plain_text(html: &str) -> String {
    let mut text = String::with_capacity(html.len());
    let mut rest = html;

    while let Some(start) = rest.find('<') {
        text.push_str(&rest[..start]);
        let Some(end) = rest[start..].find('>') else {
            rest = "";
            break;
        };
        text.push(' ');
        rest = &rest[start + end + 1..];
    }
    text.push_str(rest);

    let text = decode_entities(&text).split_whitespace().collect::<Vec<_>>().join(" ");

    text.strip_prefix(SPOILER_NOTICE)
        .map_or(text.clone(), |rest| rest.trim_start().to_owned())
}

fn decode_entities(text: &str) -> String {
    let mut decoded = String::with_capacity(text.len());
    let mut rest = text;

    while let Some(start) = rest.find('&') {
        decoded.push_str(&rest[..start]);
        rest = &rest[start..];

        let entity = rest[1..]
            .find(';')
            .filter(|&end| end <= 10)
            .and_then(|end| Some((entity(&rest[1..=end])?, end + 2)));
        match entity {
            Some((character, length)) => {
                decoded.push(character);
                rest = &rest[length..];
            }
            None => {
                decoded.push('&');
                rest = &rest[1..];
            }
        }
    }
    decoded.push_str(rest);

    decoded
}

fn entity(name: &str) -> Option<char> {
    match name {
        "amp" => Some('&'),
        "lt" => Some('<'),
        "gt" => Some('>'),
        "quot" => Some('"'),
        "apos" => Some('\''),
        "nbsp" => Some(' '),
        _ => {
            let code = name.strip_prefix('#')?;
            let code = match code.strip_prefix(['x', 'X']) {
                Some(hex) => u32::from_str_radix(hex, 16).ok()?,
                None => code.parse().ok()?,
            };
            char::from_u32(code)
        }
    }
}
