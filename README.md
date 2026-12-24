# Joel Christensen - Portfolio v3

My personal portfolio website, now running on [Laravel for Rust](https://laravel.com/rust/docs/installation) with React, Inertia.js, and Tailwind CSS. Live at [joelchristensen.dev](https://joelchristensen.dev).

Previous versions are preserved as GitHub releases:

- [`portfolio-v2.0`](https://github.com/christensenjo/portfolio/releases/tag/portfolio-v2.0) — Laravel (PHP) + Inertia React
- [`portfolio-v1.0`](https://github.com/christensenjo/portfolio/releases/tag/portfolio-v1.0) — Nuxt
- [`portfolio-v0.1`](https://github.com/christensenjo/portfolio/releases/tag/portfolio-v0.1) — Static React

## Tech Stack

- 🦀 Laravel for Rust (Axum / Tokio under the hood)
- 🖥️ React 19 with TypeScript
- 🔄 Inertia.js v3
- 🌈 `shaders` for the hero visual
- 🖌️ Tailwind CSS v4, built with Vite Plus

The site is stateless: no database, cookie sessions, in-memory cache.

## Local development

Prerequisites: Rust 1.99+ (via [rustup](https://rustup.rs)), Node.js 22.18+ / 24.11+, and the [Laravel CLI](https://laravel.com/rust/docs/installation).

```sh
cp .env.example .env
npm install
cargo run -- key:generate
npm run dev            # Rust server + Vite at http://127.0.0.1:8000
```

> On machines with Laravel Herd, Herd's `laravel` command can shadow the Rust CLI. Use `cargo run -- <command>` or the CLI's full path.

Checks:

```sh
cargo test
cargo fmt --check
cargo clippy --all-targets -- -D warnings
npm run types:check
npm run check
npm run build
```

## Deployment (Laravel Cloud)

Build commands:

```sh
npm ci --audit false
npm run build
cargo build --release
```

No deploy commands are needed (there are no migrations). Environment variables beyond Cloud's defaults:

```
APP_NAME="Joel Christensen"
APP_URL=https://joelchristensen.dev
SESSION_DRIVER=cookie
CACHE_STORE=memory
QUEUE_CONNECTION=sync
LOG_CHANNEL=laravel-cloud-socket
```

### Server-side rendering

Pages render on the server when `INERTIA_SSR=true`, the SSR bundle is built, and its Node server runs beside the binary:

- Build with `npm run build:ssr` instead of `npm run build`. It writes a self-contained `bootstrap/ssr/app.js`, so the server needs Node but no `node_modules` at runtime.
- Run `node bootstrap/ssr/app.js` as a custom background process on the app instance. It listens on `127.0.0.1:13714`, where the binary expects it.
- Set `INERTIA_SSR=true`.

When the bundle is missing or the server is unreachable, pages fall back to client rendering and the binary logs a warning once.

Health checks should target `/up`. Laravel for Rust only accepts requests for the `APP_URL` host and its subdomains, so `APP_URL` must match the domain the environment is served on (e.g. the `*.laravel.cloud` URL for a test environment).
