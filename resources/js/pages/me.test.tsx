// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import type { GameLibrary, JazzGames, Running, Shelf, TopItems } from '@/types';

type Props = {
    spotify?: TopItems | null;
    books?: Shelf | null;
    games?: GameLibrary | null;
    running?: Running | null;
    jazz?: JazzGames | null;
};

let props: Props = {};

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    usePage: () => ({ props: { name: 'Joel', appUrl: 'https://joelchristensen.dev', ...props } }),
}));

const { default: Me } = await import('@/pages/me');

const render = (pageProps: Props = {}) => {
    props = pageProps;
    return renderToStaticMarkup(<Me />);
};

const SPOTIFY: TopItems = {
    profile: 'https://open.spotify.com/user/joel',
    tracks: ['One', 'Two', 'Three', 'Four', 'Five'].map((name) => ({
        id: name,
        name,
        artists: ['Somebody'],
        url: `https://open.spotify.com/track/${name}`,
        art: null,
    })),
    artists: [{ name: 'Somebody', url: 'https://open.spotify.com/artist/1' }],
};

const NOT_CONNECTED: Props = { spotify: null, books: null, games: null, running: null, jazz: null };

/** Each breakpoint's last gridline, from the height of its gridlines. */
const gridlineHeights = (html: string) => [...html.matchAll(/--cols:\d;height:([^"]+)"/g)].map(([, height]) => height);

describe('/me', () => {
    const html = render();

    it('has a cell for every passion to land on', () => {
        for (const id of ['family', 'basketball', 'running', 'fantasy']) {
            expect(html).toContain(`id="${id}"`);
            expect(html).toContain(`data-page-part="passion-${id}"`);
        }
    });

    it('lays out every width in CSS, so the server HTML needs no reflow', () => {
        expect(html).toContain('--grid-column-base:');
        expect(html).toContain('--grid-column-sm:');
        expect(html).toContain('--grid-column-wide:');
    });

    it('has no section headings beyond the page header', () => {
        expect(html.match(/<h[1-6]/g)).toEqual(['<h1']);
    });

    it('puts the header right under the back cell', () => {
        expect(html).toMatch(/data-page-part="header"[^>]*--grid-row-wide:2 \/ span 1/);
    });

    it('runs the gridlines down to the footer, 2 cells below the scrapbook', () => {
        // 1.5 cells of header, 34, 32 and 15 of scrapbook, and the footer's margin of 2.
        expect(gridlineHeights(html)).toEqual([
            'calc(var(--cell) * 37 + var(--cell-half))',
            'calc(var(--cell) * 35 + var(--cell-half))',
            'calc(var(--cell) * 18 + var(--cell-half))',
        ]);
    });

    it("gives up Spotify's space once it's known to be missing", () => {
        expect(gridlineHeights(render({ spotify: null }))).toEqual([
            'calc(var(--cell) * 30 + var(--cell-half))',
            'calc(var(--cell) * 28 + var(--cell-half))',
            'calc(var(--cell) * 18 + var(--cell-half))',
        ]);
    });
});

describe('photos', () => {
    it('captions everyone, each bunny on its own', () => {
        const html = render();

        for (const caption of ['Emmy and Joel', 'Joel', 'Boo', 'Daisy']) expect(html).toContain(`>${caption}</span>`);
        expect(html).not.toContain('Daisy &amp; Boo');
        expect(html).not.toContain('Joel and Emmy');
    });

    it('serves WebP with a JPEG fallback at several widths', () => {
        const html = render();

        expect(html).toContain('/images/me/bunnies-640.webp 640w, /images/me/bunnies-1280.webp 1280w');
        expect(html).toContain('src="/images/me/bunnies-1280.jpg"');
    });
});

describe('the enlarged photo', () => {
    let root: Root;
    let animations: { onfinish: (() => void) | null; cancel: () => void }[];

    const trigger = (name: string) => document.querySelector<HTMLElement>(`button[data-photo="${name}"]`)!;
    const dialog = () => document.querySelector('dialog');
    const finishAnimations = () => act(() => animations.forEach((animation) => animation.onfinish?.()));
    const movePointer = (target: Element, pointerType = 'mouse') =>
        act(() => {
            target.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType }));
            vi.advanceTimersByTime(300);
        });
    const press = (key: string) =>
        act(() => {
            document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        });

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.useFakeTimers();
        animations = [];
        Element.prototype.animate = () => {
            const animation = { onfinish: null, cancel: () => {} };
            animations.push(animation);
            return animation as unknown as Animation;
        };
        vi.spyOn(window, 'matchMedia').mockImplementation(
            (query) => ({ matches: query.includes('hover: hover') }) as MediaQueryList,
        );
        props = {};
        root = createRoot(document.body.appendChild(document.createElement('div')));
        act(() => root.render(<Me />));
    });

    afterEach(() => {
        act(() => root.unmount());
        document.body.innerHTML = '';
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('opens from its button as a dialog named by its captions', () => {
        act(() => trigger('bunnies').click());

        expect(dialog()?.getAttribute('aria-label')).toBe('Boo and Daisy');
        expect(dialog()?.hasAttribute('aria-hidden')).toBe(false);
        expect([...dialog()!.querySelectorAll('figcaption span')].map((caption) => caption.textContent)).toEqual([
            'Boo',
            'Daisy',
        ]);
    });

    it('keeps the bunnies’ captions on the same spots as in the grid', () => {
        const spots = (container: Element) =>
            [...container.querySelectorAll<HTMLElement>('span')].map(({ style }) => [style.left, style.top]);
        act(() => trigger('bunnies').click());

        expect(spots(dialog()!)).toEqual(spots(trigger('bunnies')));
        expect(spots(dialog()!).flat()).toEqual(['40%', '74%', '76%', '32%']);
    });

    it.each([
        ['Escape', () => dialog()!.dispatchEvent(new Event('cancel', { cancelable: true }))],
        ['the close button', () => dialog()!.querySelector('button')!.click()],
        ['the backdrop', () => dialog()!.click()],
    ])('closes with %s and returns focus', (_, close) => {
        act(() => trigger('joel').click());
        act(() => close());
        finishAnimations();

        expect(dialog()).toBeNull();
        expect(document.activeElement).toBe(trigger('joel'));
    });

    it('follows the mouse, staying open over the enlarged copy', () => {
        movePointer(trigger('joel'));
        expect(dialog()?.getAttribute('aria-hidden')).toBe('true');

        movePointer(dialog()!.querySelector('img')!);
        expect(dialog()?.getAttribute('aria-hidden')).toBe('true');

        movePointer(document.body);
        finishAnimations();
        expect(dialog()).toBeNull();
    });

    it('stays open once clicked, wherever the mouse goes', () => {
        movePointer(trigger('joel'));
        act(() => dialog()!.querySelector('img')!.click());
        movePointer(document.body);
        finishAnimations();

        expect(dialog()?.hasAttribute('aria-hidden')).toBe(false);
    });

    it('stays away after Escape until the mouse leaves the photo', () => {
        movePointer(trigger('joel'));
        press('Escape');
        finishAnimations();
        movePointer(trigger('joel'));
        expect(dialog()).toBeNull();

        movePointer(document.body);
        movePointer(trigger('joel'));
        expect(dialog()).not.toBeNull();
    });

    it('ignores touches passing over it', () => {
        movePointer(trigger('joel'), 'touch');

        expect(dialog()).toBeNull();
    });
});

describe('hobbies', () => {
    it('shows drawings and facts, and says what is missing, without any feed', () => {
        const html = render(NOT_CONNECTED);

        expect(html).toContain('href="/work/duncd-on"');
        expect(html).toContain('105.5 laps');
        expect(html).toContain('goodreads isn’t connected right now');
        expect(html).toContain('steam isn’t connected right now');
    });

    it("doesn't call a feed missing while it loads", () => {
        expect(render()).not.toContain('isn’t connected');
    });

    it('shows what each feed brings', () => {
        const html = render({
            books: {
                profile: 'https://www.goodreads.com/user/show/1',
                name: 'currently-reading',
                books: [{ title: 'A Book', author: 'An Author', cover: null, rating: 4, url: 'https://b.test' }],
            },
            games: {
                profile: 'https://steamcommunity.com/profiles/1',
                recent: true,
                games: [
                    { id: 1, name: 'A Game', hours: 1200.5, recent_hours: 3, url: 'https://g.test', image: '/g.jpg' },
                ],
            },
            running: {
                profile: null,
                year: { runs: 12, miles: 100.5 },
                runs: [
                    {
                        name: 'A Run',
                        miles: 5,
                        time: '42:40',
                        pace: '8:32',
                        started: '2026-12-20T14:05:00Z',
                        date: '2 days ago',
                        url: 'https://r.test',
                    },
                ],
            },
            jazz: {
                latest: {
                    opponent: 'Grizzlies',
                    home: false,
                    date: '2026-12-22T02:00Z',
                    live: false,
                    score: { jazz: '110', opponent: '123' },
                    url: 'https://j.test/1',
                },
                next: {
                    opponent: 'Pacers',
                    home: true,
                    date: '2026-12-26T22:00Z',
                    live: false,
                    score: null,
                    url: 'https://j.test/2',
                },
            },
        });

        for (const text of [
            'currently reading',
            'A Book',
            '4 out of 5 stars',
            '3 h lately · 1,200.5 h total',
            '100.5 mi',
            '12 runs this year',
            '42:40 · 8:32/mi',
            'jazz @ grizzlies',
            '110–123',
            'jazz vs pacers',
            'Sat, Dec 26',
        ]) {
            expect(html).toContain(text);
        }
        expect(html).not.toContain('laps');
    });
});

describe('spotify', () => {
    it('gives each track a full row of cells', () => {
        const list = /<ol.*<\/ol>/.exec(render({ spotify: SPOTIFY }))![0];

        for (const row of [2, 3, 4, 5, 6]) {
            expect(list).toContain(`grid-column:1 / span 3;grid-row:${row} / span 1`);
        }
    });
});
