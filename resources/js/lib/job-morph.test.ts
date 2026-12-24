// @vitest-environment happy-dom

import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';

import { installJobMorph, openJob } from '@/lib/job-morph';
import type { Job } from '@/types';

// A stand-in for Inertia: each visit swaps the page's markup and fires `navigate`, as a real visit does.
const listeners = new Map<string, Set<() => void>>();
const fire = (event: string) => [...(listeners.get(event) ?? [])].forEach((listener) => listener());

const PAGES: Record<string, string> = {
    '/': `<main><h1 tabindex="-1">joel christensen</h1><a href="/work/a">a</a><a href="/work/b">b</a></main>`,
    '/work/b': `<main><a href="/#work" aria-label="Back">&lt; - -</a><h1 tabindex="-1">b</h1></main>`,
};

const render = (path: string) => {
    document.body.innerHTML = PAGES[path] ?? '<main><h1 tabindex="-1">gone</h1></main>';
    fire('navigate');
};

vi.mock('@inertiajs/react', () => ({
    router: {
        on: (event: string, listener: () => void) => {
            const set = listeners.get(event) ?? new Set();
            listeners.set(event, set.add(listener));
            return () => set.delete(listener);
        },
        visit: (path: string) => {
            window.history.pushState({}, '', path);
            render(path);
        },
    },
}));

const settled = () => new Promise((resolve) => setTimeout(resolve));

const goBackHome = async () => {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await settled();
};

beforeAll(() => {
    installJobMorph();
    // Inertia's own popstate handler, which the morph replays once it holds the old page.
    window.addEventListener('popstate', () => render(window.location.pathname));
});

describe('focus through a job morph', () => {
    it('lands on the job heading, then back on the row that opened it', async () => {
        window.history.replaceState({}, '', '/');
        render('/');
        document.querySelector<HTMLElement>('a[href="/work/b"]')!.focus();

        openJob({ slug: 'b' } as Job);
        await settled();
        expect(document.activeElement?.outerHTML).toBe('<h1 tabindex="-1">b</h1>');

        await goBackHome();
        expect(document.activeElement?.getAttribute('href')).toBe('/work/b');
    });

    it('falls back to the homepage heading when the row is gone', async () => {
        window.history.replaceState({}, '', '/');
        render('/');
        document.querySelector<HTMLElement>('a[href="/work/b"]')!.focus();
        openJob({ slug: 'b' } as Job);
        await settled();

        PAGES['/'] = PAGES['/'].replace('<a href="/work/b">b</a>', '');
        await goBackHome();
        expect(document.activeElement?.textContent).toBe('joel christensen');
    });
});
