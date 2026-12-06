use std::path::Path;

use laravel::head::Head;
use laravel::prelude::*;
use pulldown_cmark::{Parser, html};
use serde::{Deserialize, Serialize};

/// A job from `resources/content/work/{slug}.md`: TOML frontmatter between `+++` lines, then a
/// Markdown body.
#[derive(Debug, Clone, Serialize)]
pub struct Job {
    pub slug: String,
    pub name: String,
    pub role: String,
    pub href: String,
    pub summary: String,
    /// `YYYY-MM`, like `end`, which is `None` while the job is current.
    pub start: String,
    pub end: Option<String>,
    pub stack: Vec<String>,
    /// Whether a letter of recommendation is available on request.
    pub letter: bool,
    /// The Markdown body, rendered to HTML.
    pub body: String,
    #[serde(skip)]
    order: u32,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Frontmatter {
    name: String,
    role: String,
    href: String,
    summary: String,
    order: u32,
    start: String,
    end: Option<String>,
    stack: Vec<String>,
    #[serde(default)]
    letter: bool,
}

impl Job {
    /// Every job, in the order the homepage lists them.
    pub async fn all() -> laravel::Result<Vec<Job>> {
        let directory = laravel::config().app.resource_path("content/work");
        let mut entries = tokio::fs::read_dir(&directory)
            .await
            .with_context(|| format!("the work content in {} can't be read", directory.display()))?;
        let mut jobs = Vec::new();

        while let Some(entry) = entries.next_entry().await? {
            let path = entry.path();
            if path.extension().is_some_and(|extension| extension == "md") {
                jobs.push(Self::load(&path).await?);
            }
        }

        jobs.sort_by_key(|job| job.order);
        Ok(jobs)
    }

    pub async fn find(slug: &str) -> laravel::Result<Option<Job>> {
        Ok(Self::all().await?.into_iter().find(|job| job.slug == slug))
    }

    async fn load(path: &Path) -> laravel::Result<Job> {
        let slug = path.file_stem().unwrap_or_default().to_string_lossy().into_owned();
        let source = tokio::fs::read_to_string(path).await?;

        Self::parse(slug, &source).with_context(|| format!("{} isn't a valid work entry", path.display()))
    }

    fn parse(slug: String, source: &str) -> laravel::Result<Job> {
        let (frontmatter, markdown) = source
            .strip_prefix("+++")
            .and_then(|rest| rest.split_once("\n+++"))
            .ok_or_else(|| laravel::Error::msg("the file must start with TOML frontmatter between `+++` lines"))?;
        let frontmatter: Frontmatter = toml::from_str(frontmatter)?;

        let mut body = String::new();
        html::push_html(&mut body, Parser::new(markdown));

        Ok(Job {
            slug,
            name: frontmatter.name,
            role: frontmatter.role,
            href: frontmatter.href,
            summary: frontmatter.summary,
            start: frontmatter.start,
            end: frontmatter.end,
            stack: frontmatter.stack,
            letter: frontmatter.letter,
            body,
            order: frontmatter.order,
        })
    }
}

impl From<&Job> for Head {
    fn from(job: &Job) -> Self {
        Head::new()
            .title(format!("{} @ {}", job.role, job.name))
            .description(&job.summary)
    }
}
