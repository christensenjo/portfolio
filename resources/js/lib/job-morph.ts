import { router } from '@inertiajs/react';

import type { Job } from '@/types';

// A job row on the homepage and the title cell of /work/{slug} are one element in two places: a View Transition
// morphs between them. Elements opt in with `data-morph="frame|name|role|content|nav"`; homepage rows also carry
// `data-morph-job`, so only the clicked row is named. Names exist only while a morph runs, so every other view
// transition (the theme toggle) still only sees `root`.

type Direction = 'open' | 'close';

const JOB_PATH = /^\/work\/([^/]+)\/?$/;

const jobSlug = (path: string) => JOB_PATH.exec(path)?.[1] ?? null;

const inViewport = (element: Element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return bottom > 0 && top < window.innerHeight;
};

const morphParts = () => document.querySelectorAll<HTMLElement>('[data-morph]');

/** Names the morph's parts for `slug`, and reports whether the `<?` cell was named (only when it's on screen). */
const nameParts = (slug: string, includeNav: boolean) => {
    let navNamed = false;

    morphParts().forEach((element) => {
        const { morph, morphJob } = element.dataset;
        if (morphJob !== undefined && morphJob !== slug) return;
        if (morph === 'nav') {
            if (!includeNav || !inViewport(element)) return;
            navNamed = true;
        }
        element.style.viewTransitionName = `job-${morph}`;
    });

    return navNamed;
};

const clearNames = () => morphParts().forEach((element) => element.style.removeProperty('view-transition-name'));

const nextNavigate = () =>
    new Promise<void>((resolve) => {
        // A failed visit never fires `navigate`; don't hold the page frozen waiting for it.
        const timeout = window.setTimeout(done, 3000);
        const stop = router.on('navigate', done);

        function done() {
            window.clearTimeout(timeout);
            stop();
            resolve();
        }
    });

let running: ViewTransition | null = null;

/** Runs `navigate` inside a job morph; `settle` runs once the new page is in, before the new state is captured. */
const morph = (slug: string, direction: Direction, navigate: () => void, settle?: () => void) => {
    const arrive = () => {
        const arrived = nextNavigate();
        navigate();
        return arrived.then(settle);
    };

    if (!document.startViewTransition || document.visibilityState === 'hidden') {
        void arrive();
        return;
    }

    running?.skipTransition();

    const root = document.documentElement;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const classes = [calm ? 'job-calm' : 'job-morph', `job-${direction}`];
    root.classList.add(...classes);
    const navNamed = calm ? false : nameParts(slug, true);

    const transition = document.startViewTransition(async () => {
        clearNames();
        await arrive();
        if (!calm) nameParts(slug, navNamed);
    });
    running = transition;

    // A skipped transition rejects `ready`; the update still runs, so there's nothing to handle.
    transition.ready.catch(() => {});
    void transition.finished.finally(() => {
        if (running !== transition) return;
        running = null;
        clearNames();
        root.classList.remove(...classes);
    });
};

// The browser's back and forward buttons come through popstate, which Inertia answers by swapping pages with no
// transition. Between the homepage and a job, hold Inertia's handler back until the old state is captured.
let currentPath = typeof window === 'undefined' ? '/' : window.location.pathname;
let homeScrollY = 0;
let openedFromHome = false;
let replaying = false;

const onPopstate = (event: PopStateEvent) => {
    const from = currentPath;
    const to = window.location.pathname;
    const fromSlug = jobSlug(from);
    const toSlug = jobSlug(to);
    const crossing = (from === '/' && toSlug) || (fromSlug && to === '/');

    // A back swipe on a phone already animates the page; a morph on top of it would play twice.
    if (replaying || !crossing || event.hasUAVisualTransition) return;

    event.stopImmediatePropagation();
    const replay = () => {
        replaying = true;
        window.dispatchEvent(new PopStateEvent('popstate', { state: event.state }));
        replaying = false;
    };

    if (toSlug) {
        homeScrollY = window.scrollY;
        morph(toSlug, 'open', replay);
    } else {
        // Inertia restores the scroll position on the next frame, after the new state would be captured.
        morph(fromSlug!, 'close', replay, () => window.scrollTo(0, homeScrollY));
    }
};

/** Call once, before Inertia starts, so this popstate listener runs ahead of Inertia's own. */
export const installJobMorph = () => {
    window.addEventListener('popstate', onPopstate, { capture: true });
    router.on('navigate', () => {
        currentPath = window.location.pathname;
        if (!jobSlug(currentPath)) openedFromHome = false;
    });
};

/** Opens a job from its homepage row. The detail renders from the row's data at once; Inertia then fetches the page. */
export const openJob = (job: Job) => {
    homeScrollY = window.scrollY;
    morph(job.slug, 'open', () => {
        router.visit(`/work/${job.slug}`, { component: 'work/show', pageProps: { job } });
        openedFromHome = true;
    });
};

// The Navigation API isn't in every browser (or TypeScript's DOM types) yet; only these parts are used.
type NavigationHistory = { currentEntry: { index: number } | null; entries: () => { url: string | null }[] };

const previousIsHome = () => {
    const navigation = (window as Window & { navigation?: NavigationHistory }).navigation;
    const index = navigation?.currentEntry?.index;
    if (navigation && index !== undefined && index > 0) {
        const previous = navigation.entries()[index - 1]?.url;
        return previous !== null && previous !== undefined && new URL(previous).pathname === '/';
    }

    return openedFromHome;
};

/** The detail page's back link: back through history when the homepage is behind it, otherwise a fresh homepage visit. */
export const closeJob = (slug: string) => {
    if (previousIsHome()) {
        window.history.back();
        return;
    }

    // Arrived by a deep link: land with the job's row mid-screen so the title still shrinks into it.
    morph(
        slug,
        'close',
        () => router.visit('/'),
        () => {
            const row = document.querySelector(`[data-morph="frame"][data-morph-job="${CSS.escape(slug)}"]`);
            if (!row) return;
            const { top, height } = row.getBoundingClientRect();
            window.scrollTo(0, Math.max(0, window.scrollY + top + height / 2 - window.innerHeight / 2));
        },
    );
};
