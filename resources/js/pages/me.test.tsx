// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import type { GameLibrary, JazzGames, TopItems } from '@/types';

type Props = {
    spotify?: TopItems | null;
    games?: GameLibrary | null;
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

const NOT_CONNECTED: Props = { spotify: null, games: null, jazz: null };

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
        // 1.5 cells of header, 45, 46 and 25 of scrapbook, and the footer's margin of 2.
        expect(gridlineHeights(html)).toEqual([
            'calc(var(--cell) * 48 + var(--cell-half))',
            'calc(var(--cell) * 49 + var(--cell-half))',
            'calc(var(--cell) * 28 + var(--cell-half))',
        ]);
    });

    it('keeps every photo and module at least a cell from the others at every width, never touching', () => {
        const page = Object.assign(document.createElement('div'), { innerHTML: html });
        const pieces = [...page.querySelector('[data-page-part="content"] > div')!.children];
        // Three photos, basketball, running, Spotify, Letterboxd, books and games.
        expect(pieces).toHaveLength(9);

        for (const breakpoint of ['base', 'sm', 'wide']) {
            const boxes = pieces.map((piece) => {
                const style = piece.getAttribute('style')!;
                const span = (axis: string) =>
                    new RegExp(`--grid-${axis}-${breakpoint}:(\\d+) / span (\\d+)`).exec(style)!.slice(1).map(Number);
                const [col, cols] = span('column');
                const [row, rows] = span('row');
                return { left: col, right: col + cols, top: row, bottom: row + rows };
            });

            for (const [index, a] of boxes.entries()) {
                for (const b of boxes.slice(index + 1)) {
                    const apart = a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;
                    expect(apart, breakpoint).toBe(true);
                }
            }
        }
    });

    it("keeps Spotify's cells, with a turntable in them, while it loads and when it's missing", () => {
        const missing = render({ spotify: null });

        expect(gridlineHeights(missing)).toEqual(gridlineHeights(html));
        for (const page of [html, missing]) {
            expect(page).toContain('>music</p>');
            expect(page).not.toContain('connected');
        }
    });

    it("shows Spotify's top tracks in its cells once they load", () => {
        const loaded = render({ spotify: SPOTIFY });

        expect(gridlineHeights(loaded)).toEqual(gridlineHeights(html));
        expect(loaded).toContain('href="https://open.spotify.com/track/One"');
        expect(loaded).not.toContain('>music</p>');
    });
});

describe('photos', () => {
    it('captions everyone, each bunny on its own', () => {
        const html = render();

        for (const caption of ['Our Family', 'Joel', 'Boo', 'Daisy']) expect(html).toContain(`>${caption}</span>`);
        expect(html).not.toContain('Daisy &amp; Boo');
        expect(html).not.toContain('Joel and Emmy');
    });

    it('serves AVIF and WebP with a JPEG fallback at several widths', () => {
        const html = render();

        expect(html).toContain(
            '/images/me/joel-480.avif 480w, /images/me/joel-960.avif 960w, /images/me/joel-1440.avif 1440w',
        );

        expect(html).toContain(
            '/images/me/bunnies-640.webp 640w, /images/me/bunnies-960.webp 960w, /images/me/bunnies-1280.webp 1280w',
        );
        expect(html).toContain('src="/images/me/bunnies-1280.jpg"');
    });

    it('fetches the family photo, the largest paint, first and the others lazily', () => {
        const images = [...new DOMParser().parseFromString(render(), 'text/html').querySelectorAll('[data-photo] img')];
        const family = images.find((image) => image.getAttribute('src')?.includes('emmy-and-joel'));

        expect(family?.getAttribute('fetchpriority')).toBe('high');
        expect(family?.hasAttribute('loading')).toBe(false);
        expect(images.filter((image) => image.getAttribute('loading') === 'lazy')).toHaveLength(images.length - 1);
    });
});

describe('the enlarged photo', () => {
    let root: Root;

    const trigger = (name: string) => document.querySelector<HTMLElement>(`button[data-photo="${name}"]`)!;
    const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
    const settle = () =>
        act(() => {
            vi.runAllTimers();
        });

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.useFakeTimers();
        props = {};
        root = createRoot(document.body.appendChild(document.createElement('div')));
        act(() => root.render(<Me />));
    });

    afterEach(() => {
        act(() => root.unmount());
        document.body.innerHTML = '';
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('leans each photo its own way, by a few degrees, the same on every render', () => {
        const tilts = (html: string) =>
            [...html.matchAll(/--tilt:\s*(-?[\d.]+)deg/g)].map(([, degrees]) => Number(degrees));
        const first = tilts(render());

        expect(first).toHaveLength(3);
        expect(new Set(first).size).toBe(3);
        expect(new Set(first.map(Math.sign)).size).toBe(2);
        for (const degrees of first) expect(Math.abs(degrees)).toSatisfy((size: number) => size >= 1 && size <= 3);
        expect(tilts(render())).toEqual(first);
    });

    it('opens from its button as a modal dialog named by its captions', () => {
        act(() => trigger('bunnies').click());
        settle();

        const title = document.getElementById(dialog()!.getAttribute('aria-labelledby')!);
        expect(title?.textContent).toBe('Boo and Daisy');
        expect(dialog()?.getAttribute('aria-modal')).toBe('true');
        expect([...dialog()!.querySelectorAll('figcaption span')].map((caption) => caption.textContent)).toEqual([
            'Boo',
            'Daisy',
        ]);
    });

    it('names the couple’s photo Our Family', () => {
        act(() => trigger('emmy-and-joel').click());
        settle();

        expect(document.getElementById(dialog()!.getAttribute('aria-labelledby')!)?.textContent).toBe('Our Family');
    });

    it('keeps the bunnies’ captions on the same spots as in the grid', () => {
        const spots = (container: Element) =>
            [...container.querySelectorAll<HTMLElement>('figcaption span, button > span')].map(({ style }) => [
                style.left,
                style.top,
            ]);
        act(() => trigger('bunnies').click());
        settle();

        expect(spots(dialog()!)).toEqual(spots(trigger('bunnies')));
        expect(spots(dialog()!).flat()).toEqual(['40%', '74%', '76%', '32%']);
    });

    it.each([
        [
            'Escape',
            () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
        ],
        ['the close button', () => dialog()!.querySelector<HTMLElement>('[aria-label="Close"]')!.click()],
    ])('closes with %s and returns focus to the photo', (_, close) => {
        act(() => trigger('joel').focus());
        act(() => trigger('joel').click());
        settle();
        expect(dialog()).not.toBeNull();

        act(() => close());
        settle();

        expect(dialog()).toBeNull();
        expect(document.activeElement).toBe(trigger('joel'));
    });
});

describe('hobbies', () => {
    const FAVORITES = [
        'The Fellowship of the Ring',
        'J.R.R. Tolkien',
        'Range',
        'David Epstein',
        'Dune',
        'Frank Herbert',
    ];
    const FAVORITE_GAMES = ['Elden Ring', 'Star Wars: Knights of the Old Republic', 'NBA 2K16', 'Torchlight 2'];
    const gamePosters = (html: string) =>
        [...html.matchAll(/<img src="\/images\/games\/[^"]+" alt="([^"]+)"/g)].map(([, name]) => name);

    it('shows drawings, facts and favorites without any feed, and never calls one missing', () => {
        const html = render(NOT_CONNECTED);

        expect(html).toContain('href="/work/duncd-on"');
        expect(html).toContain('105.5 laps');
        expect(html).toContain('5:29');
        expect(html).toContain('1:49');
        expect(html).toContain('run a lap');
        for (const favorite of FAVORITES) expect(html).toContain(`>${favorite}<`);
        expect(gamePosters(html)).toEqual(FAVORITE_GAMES);
        expect(html).not.toContain('connected');
        // Each recently finished book's cover links to its Goodreads page, like the other posters.
        expect(html).toMatch(
            /href="https:\/\/www\.goodreads\.com\/book\/show\/44492285-dune-messiah"[^>]*><img src="\/images\/books\/dune-messiah\.jpg" alt="Dune Messiah \(Dune, #2\) by Frank Herbert"/,
        );
        // So does each favorite on the shelf, once it's pulled out.
        expect(html).toMatch(
            /href="https:\/\/www\.goodreads\.com\/book\/show\/41795733-range"[^>]*aria-label="Range by David Epstein on Goodreads"/,
        );
        expect(html).toContain('src="/images/books/range.jpg"');
        expect(html.match(/href="https:\/\/www\.goodreads\.com\/book\/show\//g)).toHaveLength(7);
    });

    it('shows what each feed brings', () => {
        const html = render({
            games: {
                profile: 'https://steamcommunity.com/profiles/1',
                recent: true,
                games: [
                    {
                        id: 1,
                        name: 'A Game',
                        hours: 20,
                        approximate: false,
                        recent_hours: 3,
                        url: 'https://g.test/1',
                        image: '/g.jpg',
                    },
                    // A game whose total Steam has wrong shows Joel's rough one.
                    {
                        id: 3,
                        name: 'A Miscounted Game',
                        hours: 3000,
                        approximate: true,
                        recent_hours: 4.5,
                        url: 'https://g.test/3',
                        image: '/g.jpg',
                    },
                    {
                        id: 2,
                        name: 'An Old Game',
                        hours: 1200.5,
                        approximate: false,
                        recent_hours: null,
                        url: 'https://g.test/2',
                        image: '/g.jpg',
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
            '3 h in 2 wks',
            '20 h total',
            '4.5 h in 2 wks',
            '~3,000 hrs',
            '1,200.5 h total',
            'jazz @ grizzlies',
            '110–123',
            'jazz vs pacers',
            'Sat, Dec 26',
            'href="https://steamcommunity.com/profiles/1"',
            ...FAVORITES,
        ]) {
            expect(html).toContain(text);
        }
        expect(html.match(/ h total/g)).toHaveLength(2);
        expect(html).toMatch(/href="https:\/\/g\.test\/1"[^>]*><img src="\/g\.jpg" alt="A Game"/);
        expect(gamePosters(html)).toEqual(FAVORITE_GAMES);
    });
});

describe('the interactive cells', () => {
    let root: Root;

    const button = (cell: string, text: string) =>
        [...document.querySelectorAll<HTMLElement>(`#${cell} button`)].find((button) =>
            button.textContent?.includes(text),
        )!;
    const game = () => document.querySelector<HTMLElement>('[aria-roledescription="game"]');

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        props = {};
        root = createRoot(document.body.appendChild(document.createElement('div')));
        act(() => root.render(<Me />));
    });

    afterEach(() => {
        act(() => root.unmount());
        document.body.innerHTML = '';
        vi.unstubAllGlobals();
    });

    it('waits in #running to be started, takes focus, and gives it back on escape', () => {
        const cell = 'running';
        const start = button(cell, 'run a lap');
        expect(game()).toBeNull();

        act(() => start.click());
        expect(document.activeElement).toBe(game());
        expect(game()!.closest(`#${cell}`)).not.toBeNull();

        act(() => {
            game()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        });
        expect(game()).toBeNull();
        expect(document.activeElement).toBe(start);
    });

    it('changes the games TV from static to each favorite in turn', () => {
        // Under reduced motion, a press cuts straight to the next game.
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query === '(prefers-reduced-motion: reduce)',
            addEventListener: () => {},
            removeEventListener: () => {},
        }));
        act(() => root.render(<Me />));
        const screen = button('games', '');
        expect(screen.getAttribute('aria-label')).toBe('Change channel, now static');

        for (const game of [
            'Elden Ring',
            'Star Wars: Knights of the Old Republic',
            'NBA 2K16',
            'Torchlight 2',
            'Elden Ring',
        ]) {
            act(() => screen.click());
            expect(screen.getAttribute('aria-label')).toBe(`Change channel, now showing ${game}`);
        }
    });

    it('pulls one favorite book off the shelf at a time, and puts it back on escape', () => {
        const range = button('fantasy', 'Range by David Epstein');
        const dune = button('fantasy', 'Dune by Frank Herbert');
        const cover = (spine: HTMLElement) => document.getElementById(spine.getAttribute('aria-controls')!)!;

        act(() => range.click());
        expect(range.getAttribute('aria-expanded')).toBe('true');
        expect(cover(range).getAttribute('href')).toBe('https://www.goodreads.com/book/show/41795733-range');

        act(() => dune.click());
        expect(range.getAttribute('aria-expanded')).toBe('false');
        expect(dune.getAttribute('aria-expanded')).toBe('true');

        act(() => {
            cover(dune).focus();
            cover(dune).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        });
        expect(dune.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(dune);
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
