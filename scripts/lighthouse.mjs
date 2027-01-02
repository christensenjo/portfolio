// `npm run lighthouse`: builds the production app (Vite assets and the release binary), serves it, and runs Lighthouse CI
// on mobile and desktop with lighthouserc.cjs. Fails unless every category scores 100 on every route.
//
//   npm run lighthouse                      build, then audit mobile and desktop
//   npm run lighthouse -- --skip-build      audit the existing build
//   npm run lighthouse -- --only=desktop    one form factor
//
// joelchristensen.dev reaches visitors over HTTP/2, and the Rust server speaks HTTP/1.1, so the audit puts a local
// HTTP/2 proxy with a throwaway certificate in front of it. Lighthouse models the two protocols' connections
// differently, and over HTTP/1.1 it would time a page the way no visitor loads it.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import http2 from 'node:http2';
import { join } from 'node:path';

const args = process.argv.slice(2);
const skipBuild = args.includes('--skip-build');
const only = args.find((a) => a.startsWith('--only='))?.slice('--only='.length);
const formFactors = only ? [only] : ['mobile', 'desktop'];
const port = Number(process.env.LHCI_PORT || 8443);
const appPort = port + 1;
const base = `https://127.0.0.1:${port}`;
const windows = process.platform === 'win32';
const binary = join('target', 'release', windows ? 'portfolio.exe' : 'portfolio');
const lhci = join('node_modules', '.bin', windows ? 'lhci.cmd' : 'lhci');

const runSync = (command, commandArgs) =>
    spawnSync(command, commandArgs, { stdio: 'inherit', shell: windows }).status === 0 || process.exit(1);
// Lighthouse runs asynchronously, so this process keeps serving the proxy while it does.
const run = (command, commandArgs, env) =>
    new Promise((resolve) => {
        const child = spawn(command, commandArgs, {
            stdio: 'inherit',
            shell: windows,
            env: { ...process.env, ...env },
        });
        child.on('exit', (code) => resolve(code ?? 1));
    });

if (!skipBuild) {
    runSync('npm', ['run', 'build']);
    runSync('cargo', ['build', '--release', '--locked']);
}
if (!existsSync(binary)) {
    console.error(`${binary} is missing: run without --skip-build.`);
    process.exit(1);
}

const tls = join('.lighthouseci', 'tls');
mkdirSync(tls, { recursive: true });
const [key, cert] = [join(tls, 'key.pem'), join(tls, 'cert.pem')];
if (!existsSync(cert)) {
    const openssl = spawnSync(
        'openssl',
        ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30'].concat([
            '-subj',
            '/CN=127.0.0.1',
            '-addext',
            'subjectAltName=IP:127.0.0.1',
        ]),
        { stdio: 'ignore' },
    );
    if (openssl.status !== 0) {
        console.error('openssl is needed to make the HTTP/2 proxy a local certificate.');
        process.exit(1);
    }
}

// The app needs an encryption key. Use the configured one when there is one; an audit run never reads old cookies.
const envKey = existsSync('.env') ? /^APP_KEY=(.+)$/m.exec(readFileSync('.env', 'utf8'))?.[1] : undefined;
const appKey = process.env.APP_KEY || envKey || `base64:${randomBytes(32).toString('base64')}`;

const server = spawn(binary, ['serve', '--host', '127.0.0.1', '--port', String(appPort)], {
    stdio: ['ignore', 'inherit', 'inherit'],
    env: {
        ...process.env,
        APP_ENV: 'production',
        APP_DEBUG: 'false',
        APP_URL: base,
        APP_KEY: appKey,
        LOG_LEVEL: 'warn',
        INERTIA_SSR: 'false',
        // The audit measures the pages, not the live feeds, so /me and the now-playing widget show their drawings.
        LETTERBOXD_REVIEWS: 'false',
        BASKETBALL_NBA_FEED: 'false',
        SPOTIFY_CLIENT_ID: '',
        SPOTIFY_CLIENT_SECRET: '',
        SPOTIFY_REFRESH_TOKEN: '',
        STEAM_API_KEY: '',
    },
});
const stop = () => server.exitCode === null && server.kill('SIGTERM');
process.on('exit', stop);
process.on('SIGINT', () => process.exit(130));

const HOP_BY_HOP = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-connection'];
const proxy = http2.createSecureServer({ key: readFileSync(key), cert: readFileSync(cert) }, (request, response) => {
    const headers = Object.fromEntries(Object.entries(request.headers).filter(([name]) => !name.startsWith(':')));
    headers.host = request.headers[':authority'];
    const upstream = http.request(
        { host: '127.0.0.1', port: appPort, path: request.url, method: request.method, headers },
        (reply) => {
            for (const name of HOP_BY_HOP) delete reply.headers[name];
            response.writeHead(reply.statusCode ?? 502, reply.headers);
            reply.pipe(response);
        },
    );
    upstream.on('error', () => response.headersSent || response.writeHead(502).end());
    request.pipe(upstream);
});
await new Promise((resolve) => proxy.listen(port, '127.0.0.1', resolve));

const ready = async () => {
    for (let i = 0; i < 100; i++) {
        if (server.exitCode !== null) return false;
        try {
            if ((await fetch(`http://127.0.0.1:${appPort}/up`)).ok) return true;
        } catch {
            // Not listening yet.
        }
        await new Promise((r) => setTimeout(r, 200));
    }
    return false;
};
if (!(await ready())) {
    console.error(`The server did not start on 127.0.0.1:${appPort}.`);
    process.exit(1);
}

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Median score per route and category from the runs LHCI just collected. */
const summarize = (formFactor) => {
    const byUrl = new Map();
    for (const file of readdirSync('.lighthouseci').filter((f) => f.startsWith('lhr-') && f.endsWith('.json'))) {
        const lhr = JSON.parse(readFileSync(join('.lighthouseci', file), 'utf8'));
        const route = new URL(lhr.requestedUrl).pathname;
        if (!byUrl.has(route)) byUrl.set(route, []);
        byUrl.get(route).push(lhr);
    }
    const rows = [...byUrl].map(([route, lhrs]) => ({
        route,
        ...Object.fromEntries(
            CATEGORIES.map((c) => [c, Math.round(median(lhrs.map((l) => l.categories[c].score ?? 0)) * 100)]),
        ),
    }));
    console.log(`\nMedian scores, ${formFactor} (${rows[0] ? byUrl.get(rows[0].route).length : 0} runs each):`);
    console.table(Object.fromEntries(rows.map(({ route, ...scores }) => [route, scores])));
};

let failed = false;
for (const formFactor of formFactors) {
    console.log(`\n==> Lighthouse, ${formFactor}`);
    const env = { LHCI_FORM_FACTOR: formFactor, LHCI_BASE_URL: base };
    if ((await run(lhci, ['collect', '--config=lighthouserc.cjs'], env)) !== 0) {
        failed = true;
        continue;
    }
    summarize(formFactor);
    // Keep only this run's reports.
    rmSync(join('.lighthouseci', 'reports', formFactor), { recursive: true, force: true });
    await run(lhci, ['upload', '--config=lighthouserc.cjs'], env);
    if ((await run(lhci, ['assert', '--config=lighthouserc.cjs'], env)) !== 0) failed = true;
}

proxy.close();
stop();
if (failed) {
    console.error('\nLighthouse: a category scored below 100. Reports are in .lighthouseci/reports/.');
    process.exit(1);
}
console.log('\nLighthouse: 100 in every category on every route, mobile and desktop.');
