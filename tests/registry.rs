use std::path::Path;

use laravel::testing::prelude::*;
use serde_json::Value;

const ITEMS: [&str; 7] = [
    "theme",
    "badge",
    "navigation-menu",
    "toggle",
    "tooltip",
    "hover-hint",
    "grid",
];

#[laravel::test]
async fn the_registry_serves_every_item(app: Application) {
    let registry = app.get("/r/registry.json").await.assert_ok().json();
    let names: Vec<&str> = registry["items"]
        .as_array()
        .expect("the registry has items")
        .iter()
        .map(|item| item["name"].as_str().expect("each item has a name"))
        .collect();

    assert_eq!(registry["name"], "joel");
    assert_eq!(names, ITEMS);

    for name in ITEMS {
        let item = app.get(format!("/r/{name}.json")).await.assert_ok().json();

        assert_eq!(item["name"], name);
    }
}

#[laravel::test]
async fn each_component_ships_the_code_the_site_runs(app: Application) {
    for name in ITEMS {
        let item = app.get(format!("/r/{name}.json")).await.json();

        for file in item["files"].as_array().into_iter().flatten() {
            let path = file["path"].as_str().expect("each file has a path");

            assert_eq!(
                file["content"].as_str().expect("each file has content"),
                read_source(path),
                "/r/{name}.json is stale: run `npm run registry:build`"
            );
        }
    }
}

#[laravel::test]
async fn the_theme_uses_the_site_tokens(app: Application) {
    let theme = app.get("/r/theme.json").await.json();
    let site_css = read_source("resources/css/app.css");
    let mut declarations = Vec::new();

    for scope in ["theme", "light", "dark"] {
        for (name, value) in theme["cssVars"][scope].as_object().into_iter().flatten() {
            declarations.push(format!("--{name}: {};", value.as_str().unwrap_or_default()));
        }
    }
    collect_declarations(&theme["css"], &mut declarations);

    for declaration in declarations {
        assert!(
            site_css.contains(&declaration),
            "`{declaration}` in registry.json's theme is not in app.css"
        );
    }
}

fn read_source(path: &str) -> String {
    std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join(path))
        .unwrap_or_else(|_| panic!("{path} exists"))
        .replace("\r\n", "\n")
}

fn collect_declarations(rules: &Value, declarations: &mut Vec<String>) {
    for (key, value) in rules.as_object().into_iter().flatten() {
        match value {
            Value::String(value) => declarations.push(format!("{key}: {value};")),
            nested => collect_declarations(nested, declarations),
        }
    }
}
