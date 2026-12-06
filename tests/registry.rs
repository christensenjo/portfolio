use std::path::Path;

use laravel::testing::prelude::*;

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
async fn the_registry_lists_every_item(app: Application) {
    let registry = app.get("/r/registry.json").await.assert_ok().json();
    let names: Vec<&str> = registry["items"]
        .as_array()
        .expect("the registry has items")
        .iter()
        .map(|item| item["name"].as_str().unwrap())
        .collect();

    assert_eq!(registry["name"], "joel");
    assert_eq!(names, ITEMS);
}

#[laravel::test]
async fn each_item_is_served_as_json(app: Application) {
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
            let path = file["path"].as_str().unwrap();
            let source = std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join(path))
                .unwrap_or_else(|_| panic!("{path} exists"));

            assert_eq!(
                file["content"].as_str().unwrap(),
                source.replace("\r\n", "\n"),
                "/r/{name}.json is stale: run `npm run registry:build`"
            );
        }
    }
}

#[laravel::test]
async fn the_theme_carries_the_three_accents(app: Application) {
    let theme = app.get("/r/theme.json").await.json();

    for accent in ["vue", "laravel", "tailwind"] {
        assert_eq!(
            theme["css"][format!(":root[data-accent='{accent}']")]["--primary"],
            format!("var(--primary-{accent})")
        );
    }
}
