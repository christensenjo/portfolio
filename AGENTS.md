# Joel Christensen Portfolio (v3) — Laravel for Rust

Joel Christensen's personal portfolio (joelchristensen.dev): a Laravel for Rust backend with an Inertia v3 + React + TypeScript + Tailwind frontend, deployed on Laravel Cloud. The previous Laravel (PHP) version is preserved as the `portfolio-v2.0` GitHub release.

Some developers keep a personal, gitignored `AGENTS.local.md` at the repo root for issue tracking and agent process. If it exists, read it and follow it on those questions.

## Stateless by design

The site has no database. `laravel-rust` is used without any `database-*` feature, so there are no migrations, models, or auth. Sessions use the `cookie` driver, cache uses `memory`, and the queue is `sync` (see `.env.example`). Adding a database later means enabling a feature such as `database-postgres` in `Cargo.toml`, restoring `with_migrations` in `src/app.rs`, and attaching a database in Laravel Cloud.

## Project Layout

- `src/app.rs` — Application configuration (`Application::configure()`): routing, `/up` health check, and middleware.
- `src/routes/web.rs` — Web routes (`/` renders the `home` Inertia page).
- `src/http/handlers/` — Request handlers organized by resource.
- `src/http/middleware/` — Application middleware (including `HandleInertiaRequests`, which shares `name` and `appUrl`).
- `resources/views/app.html` — Inertia root view (MiniJinja), including default SEO / Open Graph tags.
- `resources/js/pages/` — Inertia React page components (`home.tsx`, `Error.tsx`).
- `resources/js/components/`, `resources/js/hooks/` — Portfolio sections, shader hero visual, theme provider.
- `tests/` — Feature tests (`#[laravel::test]`).

## Laravel CLI on this machine

Laravel Herd also provides a `laravel` command (the PHP installer). The Laravel for Rust CLI lives at `%USERPROFILE%\.laravel\bin\laravel.exe`; call it by full path or use `cargo run -- <command>`.

## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `cargo run -- <command>` if the `laravel` CLI is not installed
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`
- Run frontend tests: `npm test` (Vitest through Vite Plus with its own `vitest.config.ts`; specs sit next to the component as `*.test.tsx`)
- Typecheck frontend: `npm run types:check`
- Lint/format frontend: `npm run check` / `npm run check:fix`
- Build frontend assets: `npm run build` (or `npm run build:ssr` for SSR)

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworks—use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` — Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` — Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
- `inertia-frontend` — Building Inertia v3 + React + TypeScript pages, forms, shared props, and Vite Plus assets.
