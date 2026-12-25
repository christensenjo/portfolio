use laravel::http::client;
use laravel::prelude::*;
use laravel::time::Timestamp;
use roxmltree::{Document, Node};
use serde::{Deserialize, Serialize};

use super::cached;
use crate::config::Goodreads;

const SHELF_KEY: &str = "goodreads.shelf";
const READ_SHELF: &str = "read";
const BOOK_COUNT: usize = 2;
const ACTIVE_STAR: &str = "star_active";

/// The books on one of Joel's shelves, most recent first, with his profile for the "/goodreads" link.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Shelf {
    pub profile: String,
    /// The shelf's slug, such as `currently-reading` or `read`.
    pub name: String,
    pub books: Vec<Book>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Book {
    pub title: String,
    pub author: String,
    pub cover: Option<String>,
    /// Stars out of five; `None` when Joel hasn't rated the book.
    pub rating: Option<usize>,
    pub url: String,
}

/// Joel's configured shelf, his recent reads while that's empty, or `None` when neither can be shown.
pub async fn shelf(goodreads: &Goodreads) -> Option<Shelf> {
    let user_id = goodreads.user_id()?;

    cached(SHELF_KEY, 3.hours(), fetch_shelf(user_id, goodreads.shelf())).await
}

async fn fetch_shelf(user_id: &str, configured: &str) -> Option<Shelf> {
    let mut name = configured;
    let mut books = fetch_books(user_id, name).await?;
    if books.is_empty() && name != READ_SHELF {
        name = READ_SHELF;
        books = fetch_books(user_id, name).await?;
    }

    (!books.is_empty()).then(|| Shelf {
        profile: format!("https://www.goodreads.com/user/show/{user_id}"),
        name: name.to_owned(),
        books,
    })
}

// Goodreads retired its shelf RSS feeds (`/review/list_rss`) in October 2026: they're a 404 for every user. The
// widget it offers for embedding a shelf on other sites is public and lists the same books...
async fn fetch_books(user_id: &str, shelf: &str) -> Option<Vec<Book>> {
    let sort = if shelf == READ_SHELF {
        "date_read"
    } else {
        "date_updated"
    };
    // Goodreads remembers a widget's books by its ID, so a fixed one would never update...
    let widget_id = Timestamp::now().as_millisecond().to_string();

    let response = client::get("https://www.goodreads.com/review/custom_widget/{user_id}")
        .url_parameters([("user_id", user_id)])
        .query([
            ("shelf", shelf),
            ("sort", sort),
            ("order", "d"),
            ("num_books", &BOOK_COUNT.to_string()),
            ("cover_size", "medium"),
            ("show_author", "1"),
            ("show_cover", "1"),
            ("show_rating", "1"),
            ("show_title", "1"),
            ("widget_id", &widget_id),
        ])
        .timeout(3.seconds())
        .await
        .inspect_err(|error| tracing::warn!(%error, "couldn't reach Goodreads"))
        .ok()?;
    if !response.successful() {
        tracing::warn!(status = %response.status(), shelf, "Goodreads couldn't serve the shelf");
        return None;
    }

    parse(&response.text())
}

/// The books in the widget's script, which assigns their markup to `widget_code` as one string literal.
fn parse(script: &str) -> Option<Vec<Book>> {
    let Some((_, literal)) = script.split_once("widget_code = '") else {
        tracing::warn!("Goodreads' shelf widget has no markup");
        return None;
    };
    let markup = string_literal(literal).replace("&nbsp;", " ");
    let document = Document::parse(markup.trim())
        .inspect_err(|error| tracing::warn!(%error, "Goodreads' shelf widget isn't well-formed"))
        .ok()?;

    Some(
        document
            .descendants()
            .filter(|node| has_class(*node, "gr_custom_each_container_"))
            .filter_map(book)
            .take(BOOK_COUNT)
            .collect(),
    )
}

fn book(container: Node) -> Option<Book> {
    let title = part(container, "gr_custom_title_").and_then(link)?;
    let author = part(container, "gr_custom_author_").and_then(link)?;
    let stars = images(part(container, "gr_custom_rating_"))
        .filter(|src| src.contains(ACTIVE_STAR))
        .count();

    Some(Book {
        title: title.text()?.trim().to_owned(),
        author: author.text()?.trim().to_owned(),
        cover: images(part(container, "gr_custom_book_container_"))
            .find(|src| !src.contains("nophoto"))
            .map(str::to_owned),
        rating: (stars > 0).then_some(stars),
        url: title.attribute("href")?.split('?').next()?.to_owned(),
    })
}

fn part<'a, 'input>(container: Node<'a, 'input>, class: &str) -> Option<Node<'a, 'input>> {
    container.descendants().find(|node| has_class(*node, class))
}

fn link<'a, 'input>(part: Node<'a, 'input>) -> Option<Node<'a, 'input>> {
    part.descendants().find(|node| node.has_tag_name("a"))
}

fn images<'a>(part: Option<Node<'a, '_>>) -> impl Iterator<Item = &'a str> {
    part.into_iter()
        .flat_map(|part| part.descendants())
        .filter_map(|node| node.attribute("src"))
}

// Every class in the widget ends in its ID...
fn has_class(node: Node, prefix: &str) -> bool {
    node.attribute("class").is_some_and(|class| class.starts_with(prefix))
}

/// The value of a single-quoted JavaScript string, read from just after its opening quote.
fn string_literal(source: &str) -> String {
    let mut value = String::with_capacity(source.len());
    let mut characters = source.chars();

    while let Some(character) = characters.next() {
        match character {
            '\'' => break,
            '\\' => match characters.next() {
                Some('n' | 'r' | 't') => value.push(' '),
                Some(escaped) => value.push(escaped),
                None => break,
            },
            _ => value.push(character),
        }
    }

    value
}

#[cfg(test)]
mod tests {
    use super::*;

    const SCRIPT: &str = r##"  var widget_code = '  <div class=\"gr_custom_container_1\">\n    <h2 class=\"gr_custom_header_1\"><a href=\"https://www.goodreads.com/review/list/1?shelf=read&amp;utm_medium=api\">books<\/a><\/h2>\n
      <div class=\"gr_custom_each_container_1\">\n
          <div class=\"gr_custom_book_container_1\"><a title=\"The Hobbit\" href=\"https://www.goodreads.com/review/show/10?utm_medium=api&amp;utm_source=custom_widget\"><img alt=\"The Hobbit\" border=\"0\" src=\"https://i.gr-assets.com/books/10._SX98_.jpg\" /><\/a><\/div>\n
          <div class=\"gr_custom_rating_1\"><span title=\"liked it\"><img src=\"https://s.gr-assets.com/images/layout/gr_flat_red_star_active.png\" /><img src=\"https://s.gr-assets.com/images/layout/gr_flat_red_star_active.png\" /><img src=\"https://s.gr-assets.com/images/layout/gr_flat_red_star_active.png\" /><img src=\"https://s.gr-assets.com/images/layout/gr_flat_red_star_inactive.png\" /><img src=\"https://s.gr-assets.com/images/layout/gr_flat_red_star_inactive.png\" /><\/span><\/div>\n
          <div class=\"gr_custom_title_1\"><a href=\"https://www.goodreads.com/review/show/10?utm_medium=api&amp;utm_source=custom_widget\">The Hobbit<\/a><\/div>\n
          <div class=\"gr_custom_author_1\">\n            by <a href=\"https://www.goodreads.com/author/show/1\">J.R.R. Tolkien<\/a>\n<\/div>\n
      <\/div>\n
      <div class=\"gr_custom_each_container_1\">\n
          <div class=\"gr_custom_book_container_1\"><a href=\"https://www.goodreads.com/review/show/11\"><img src=\"https://s.gr-assets.com/assets/nophoto/book/111x148.png\" /><\/a><\/div>\n
          <div class=\"gr_custom_rating_1\"><span><img src=\"https://s.gr-assets.com/images/layout/gr_flat_red_star_inactive.png\" /><\/span><\/div>\n
          <div class=\"gr_custom_title_1\"><a href=\"https://www.goodreads.com/review/show/11\">Gulliver\'s Travels &amp; Other Writings<\/a><\/div>\n
          <div class=\"gr_custom_author_1\">by <a href=\"https://www.goodreads.com/author/show/2\">Jonathan Swift<\/a><\/div>\n
      <\/div>\n  <br style=\"clear: both\"/>\n  <\/div>\n'
      var widget_div = document.getElementById('gr_custom_widget_1')"##;

    #[test]
    fn it_reads_the_books_in_the_widget() {
        assert_eq!(
            parse(SCRIPT),
            Some(vec![
                Book {
                    title: "The Hobbit".into(),
                    author: "J.R.R. Tolkien".into(),
                    cover: Some("https://i.gr-assets.com/books/10._SX98_.jpg".into()),
                    rating: Some(3),
                    url: "https://www.goodreads.com/review/show/10".into(),
                },
                Book {
                    title: "Gulliver's Travels & Other Writings".into(),
                    author: "Jonathan Swift".into(),
                    cover: None,
                    rating: None,
                    url: "https://www.goodreads.com/review/show/11".into(),
                },
            ])
        );
    }

    #[test]
    fn a_shelf_without_books_is_empty() {
        let script = r#"var widget_code = '<div class=\"gr_custom_container_1\"><\/div>'"#;

        assert_eq!(parse(script), Some(Vec::new()));
    }

    #[test]
    fn anything_else_is_a_failure() {
        assert_eq!(parse("<html>Page not found</html>"), None);
        assert_eq!(parse("var widget_code = '<div><p></div>'"), None);
    }
}
