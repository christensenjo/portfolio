import { router } from '@inertiajs/react';

import type { PassionId } from '@/components/passions';
import type { Job } from '@/types';

// A job row on the homepage and the title cell of /work/{slug} are one element in two places: a View Transition
// morphs between them. Elements opt in with `data-job-part="frame|name|role|content|nav"`; homepage rows also carry
// `data-job-slug`, so only the clicked row is named. Names exist only while a morph runs, so every other view
// transition (the theme toggle) still only sees `root`.
//
// The homepage morphs into /system and /me the same way: the `nav` cell and `data-page-part="corner"` slide between
// the 3-column and the wide grid, and `data-page-part="content"` rises in like a job's content. /me also shares the
// `{ more about me }` heading with its page header (`header`) and each passion with its cell (`passion-{id}`).

type Direction = 'open' | 'close';

/** Names a morph's parts. Called once on the old page and again on the new one with what the first call returned. */
type NameParts<Named> = (namedBefore?: Named) => Named;

const JOB_PATH = /^\/work\/([^/]+)\/?$/;

const SYSTEM_PATH = '/system';

const ME_PATH = '/me';

const PAGE_PATHS = [SYSTEM_PATH, ME_PATH];

const jobSlug = (path: string) => JOB_PATH.exec(path)?.[1] ?? null;

const inViewport = (element: Element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return bottom > 0 && top < window.innerHeight;
};

const morphParts = () => document.querySelectorAll<HTMLElement>('[data-job-part]');

/** Names the morph's parts for `slug`, and reports whether the `<?` cell was named (only when it's on screen). */
const nameParts = (slug: string, includeNav: boolean) => {
    let navNamed = false;

    morphParts().forEach((element) => {
        const { jobPart: part, jobSlug: partSlug } = element.dataset;
        if (partSlug !== undefined && partSlug !== slug) return;
        if (part === 'nav') {
            if (!includeNav || !inViewport(element)) return;
            navNamed = true;
        }
        element.style.viewTransitionName = `job-${part}`;
    });

    return navNamed;
};

const jobParts =
    (slug: string): NameParts<boolean> =>
    (navNamed = true) =>
        nameParts(slug, navNamed);

// Only parts on screen on the old page are shared, so nothing flies in from off screen; content is never shared.
const pageParts =
    (shares: (part: string) => boolean): NameParts<Set<string>> =>
    (namedBefore) => {
        const named = new Set<string>();

        document.querySelectorAll<HTMLElement>('[data-page-part], [data-job-part="nav"]').forEach((element) => {
            const part = element.dataset.pagePart ?? 'nav';
            const shared = part !== 'content';
            if (shared && (!shares(part) || !inViewport(element) || (namedBefore && !namedBefore.has(part)))) return;
            element.style.viewTransitionName = `job-${part}`;
            // CSS can't match names by prefix, so every passion's group shares a class for its animation.
            if (part.startsWith('passion-')) element.style.setProperty('view-transition-class', 'job-passion');
            named.add(part);
        });

        return named;
    };

const systemParts = pageParts((part) => part === 'nav' || part === 'corner');

/** /me shares its header, and the passion it opened on (if any) with that passion on the homepage. */
const meParts = (passion: PassionId | null) =>
    pageParts((part) => part === 'nav' || part === 'corner' || part === 'header' || part === `passion-${passion}`);

/** The parts shared between the homepage and the page under it at `path`. */
const pagePartsFor = (path: string, passion: PassionId | null) => (path === ME_PATH ? meParts(passion) : systemParts);

const clearNames = () =>
    document.querySelectorAll<HTMLElement>('[data-job-part], [data-page-part]').forEach((element) => {
        element.style.removeProperty('view-transition-name');
        element.style.removeProperty('view-transition-class');
    });

// Resolves when the new page is in. A failed visit never fires `navigate`, but it does fire `finish`.
const nextNavigate = () =>
    new Promise<void>((resolve) => {
        const stops = [router.on('navigate', done), router.on('finish', done)];

        function done() {
            stops.forEach((stop) => stop());
            resolve();
        }
    });

let running: { transition: ViewTransition; classes: string[] } | null = null;

/** Modified clicks (new tab, new window) keep a link's default behaviour. */
export const isPlainClick = (event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>) =>
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** A link click handler that runs `action` in place of the visit, for plain clicks only (and when `when` holds). */
export const onPlainClick =
    (action: () => void, when: () => boolean = () => true) =>
    (event: Parameters<typeof isPlainClick>[0] & Pick<MouseEvent, 'preventDefault'>) => {
        if (!isPlainClick(event) || !when()) return;
        event.preventDefault();
        action();
    };

/** Runs `navigate` inside a morph; `settle` runs once the new page is in, before the new state is captured. */
const morph = <Named>(name: NameParts<Named>, direction: Direction, navigate: () => void, settle?: () => void) => {
    const arrive = () => {
        const arrived = nextNavigate();
        navigate();
        return arrived.then(settle);
    };

    if (!document.startViewTransition || document.visibilityState === 'hidden') {
        void arrive();
        return;
    }

    const root = document.documentElement;
    if (running) {
        running.transition.skipTransition();
        root.classList.remove(...running.classes);
    }

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const classes = [calm ? 'job-calm' : 'job-morph', `job-${direction}`];
    root.classList.add(...classes);
    const named = calm ? undefined : name();

    const transition = document.startViewTransition(async () => {
        clearNames();
        await arrive();
        if (!calm) name(named);
    });
    running = { transition, classes };

    // A skipped transition rejects `ready`; the update still runs, so there's nothing to handle.
    transition.ready.catch(() => {});
    void transition.finished.finally(() => {
        if (running?.transition !== transition) return;
        running = null;
        clearNames();
        root.classList.remove(...classes);
    });
};

// The browser's back and forward buttons come through popstate, which Inertia answers by swapping pages with no
// transition. Between the homepage and a job or /system, hold Inertia's handler back until the old state is captured.
let currentPath = typeof window === 'undefined' ? '/' : window.location.pathname;
// The homepage scroll when a job or /system opened, or null when this document never left the homepage for one.
let homeScrollY: number | null = null;
// The path the homepage last opened with a click, while it's still the current page.
let openedFromHome: string | null = null;
// The passion /me last opened on, so going back home shrinks its cell into the passion again.
let mePassion: PassionId | null = null;
// The link focused when the homepage was left, found again by its href and position since the homepage re-renders.
let origin: { href: string; index: number } | null = null;
let replaying = false;

const linksTo = (href: string) =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((link) => link.getAttribute('href') === href);

const leaveHome = () => {
    homeScrollY = window.scrollY;
    const href = document.activeElement?.getAttribute('href');
    origin = href ? { href, index: linksTo(href).indexOf(document.activeElement as HTMLAnchorElement) } : null;
};

/** Focuses `target`, or the page's heading without one, keeping the scroll a morph just set. */
const focusPage = (target?: HTMLElement | null) =>
    (target ?? document.querySelector<HTMLElement>('main h1'))?.focus({ preventScroll: true });

/** Back on the homepage, focus returns to the link that left it. */
const returnFocus = () => {
    const link = origin && linksTo(origin.href)[origin.index];
    origin = null;
    focusPage(link);
};

// Inertia restores the scroll on the next frame, after the new state is captured, and from a position it saves
// 100ms after scrolling stops; a quick scroll-and-click leaves it stale. Set it now, then again after Inertia's.
const restoreHomeScroll = () => {
    const y = homeScrollY;
    if (y === null) return;
    window.scrollTo(0, y);
    window.requestAnimationFrame(() => window.scrollTo(0, y));
};

const onPopstate = (event: PopStateEvent) => {
    const from = currentPath;
    const to = window.location.pathname;
    const fromSlug = jobSlug(from);
    const toSlug = jobSlug(to);
    const crossingPage = (from === '/' && PAGE_PATHS.includes(to)) || (PAGE_PATHS.includes(from) && to === '/');
    const crossing = (from === '/' && toSlug) || (fromSlug && to === '/') || crossingPage;

    // A back swipe on a phone already animates the page; a morph on top of it would play twice.
    if (replaying || !crossing || event.hasUAVisualTransition) return;

    event.stopImmediatePropagation();
    currentPath = to;
    const replay = () => {
        replaying = true;
        // The current entry, not the event's: another press may have moved history on since.
        window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state as unknown }));
        replaying = false;
    };

    const replayMorph = (direction: Direction, settle?: () => void) => {
        if (crossingPage) morph(pagePartsFor(from === '/' ? to : from, mePassion), direction, replay, settle);
        else morph(jobParts((toSlug ?? fromSlug)!), direction, replay, settle);
    };

    if (from === '/') {
        leaveHome();
        replayMorph('open', focusPage);
    } else {
        replayMorph('close', () => {
            restoreHomeScroll();
            returnFocus();
        });
    }
};

/** Call once, before Inertia starts, so this popstate listener runs ahead of Inertia's own. */
export const installJobMorph = () => {
    window.addEventListener('popstate', onPopstate, { capture: true });
    router.on('navigate', () => {
        currentPath = window.location.pathname;
        if (currentPath !== openedFromHome) openedFromHome = null;
    });
};

/** Opens a job from its homepage row. The detail renders from the row's data at once; Inertia then fetches the page. */
export const openJob = (job: Job) => {
    leaveHome();
    morph(
        jobParts(job.slug),
        'open',
        () => {
            openedFromHome = `/work/${job.slug}`;
            router.visit(openedFromHome, { component: 'work/show', pageProps: { job } });
        },
        focusPage,
    );
};

/** Opens /system from the homepage. It has no props of its own, so it renders at once from the shared ones. */
export const openSystem = () => {
    leaveHome();
    morph(
        systemParts,
        'open',
        () => {
            openedFromHome = SYSTEM_PATH;
            router.visit(SYSTEM_PATH, { component: 'system' });
        },
        focusPage,
    );
};

/** Scrolls so `element` sits mid-screen. */
const centre = (element: Element) => {
    const { top, height } = element.getBoundingClientRect();
    window.scrollTo(0, Math.max(0, window.scrollY + top + height / 2 - window.innerHeight / 2));
};

/**
 * Opens /me from the homepage, on a passion's cell when given one (its element id on /me). Its media props are
 * deferred, so it renders at once and they load after. A passion visit preserves the scroll, or Inertia would
 * scroll to the hash itself a beat after the morph captured the page; the cell is centred before the capture.
 */
export const openMe = (passion: PassionId | null = null) => {
    leaveHome();
    mePassion = passion;
    morph(
        meParts(passion),
        'open',
        () => {
            openedFromHome = ME_PATH;
            const url = passion === null ? ME_PATH : `${ME_PATH}#${passion}`;
            router.visit(url, { component: 'me', preserveScroll: passion !== null });
        },
        () => {
            const cell = passion === null ? null : document.getElementById(passion);
            if (cell) centre(cell);
            focusPage(cell);
        },
    );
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

    return openedFromHome === window.location.pathname;
};

/** The detail page's back link: back through history when the homepage is behind it, otherwise a fresh homepage visit. */
export const closeJob = (slug: string) => {
    if (previousIsHome()) {
        window.history.back();
        return;
    }

    // Arrived by a deep link: land with the job's row mid-screen so the title still shrinks into it, and focus it.
    origin = { href: `/work/${slug}`, index: 0 };
    morph(
        jobParts(slug),
        'close',
        () => router.visit('/'),
        () => {
            const row = document.querySelector(`[data-job-part="frame"][data-job-slug="${CSS.escape(slug)}"]`);
            if (row) centre(row);
            returnFocus();
        },
    );
};

/** The back cell on /system and /me: back through history when the homepage is behind it, otherwise a fresh homepage visit. */
export const closePage = () => {
    if (previousIsHome()) {
        window.history.back();
        return;
    }

    morph(pagePartsFor(window.location.pathname, null), 'close', () => router.visit('/'), focusPage);
};
