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
npm run lighthouse   # production build + Lighthouse CI, mobile and desktop; fails below 100 in any category
```

## Lighthouse

`npm run lighthouse` builds the Vite assets and the release binary, serves the binary behind a local HTTP/2 proxy on `https://127.0.0.1:8443`, and runs Lighthouse CI (`lighthouserc.cjs`) on `/`, `/me`, `/system` and each `/work/*` page, first as a phone (Lighthouse's default throttling), then as a desktop. Each route runs three times, and the median of every category (Performance, Accessibility, Best Practices, SEO) must be 100. It prints a table of the medians and keeps the HTML reports in `.lighthouseci/reports/`. `-- --skip-build` audits the current build, and `-- --only=mobile` or `-- --only=desktop` runs one form factor. It needs Chrome (set `CHROME_PATH` if Lighthouse cannot find it) and `openssl`, which makes the proxy a throwaway certificate. The `Lighthouse` GitHub workflow runs the same command on every pull request and push to `main`.

The proxy is there because visitors reach the site over HTTP/2, while the Rust server speaks HTTP/1.1, and Lighthouse models the two protocols' connections differently. The audit turns the live feeds off, so `/me` shows its drawings. It measures the build, not the live domain: there, Cloudflare's bot-detection script (`/cdn-cgi/challenge-platform/…`) is injected at the edge and costs Best Practices points with browser deprecation warnings.

What keeps the pages fast:

- The server compresses responses with Brotli or gzip, and sends Vite's fingerprinted files with a one-year immutable `Cache-Control` and other public files with one day (`src/http/middleware/static_cache.rs`).
- The first render runs in a React transition, so React builds the page in short slices instead of one long task.
- The hero shader (`shaders`, WebGPU only, about 300 KB) loads only in a browser with a WebGPU adapter; without one it would draw nothing.
- `/me` preloads its first photo, the page's largest paint, from the HTML, and its photos come in AVIF and WebP at widths close to their cells.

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
