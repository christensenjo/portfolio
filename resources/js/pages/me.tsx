import { usePage } from '@inertiajs/react';

import { BackCell } from '@/components/back-cell';
import { FooterSection } from '@/components/footer-section';
import { Cell, Grid, Gridlines } from '@/components/grid';
import { Basketball } from '@/components/me/basketball';
import { Books } from '@/components/me/books';
import { Games } from '@/components/me/games';
import { Letterboxd } from '@/components/me/letterboxd';
import { Photos } from '@/components/me/photos';
import { Running } from '@/components/me/running';
import { Spotify, SPOTIFY_ROWS } from '@/components/me/spotify';
import { closePage, onPlainClick } from '@/lib/job-morph';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';
import { SOCIAL_LINKS } from '@/lib/social-links';
import type { GameLibrary, JazzGames, Review, Running as RunningData, Shelf, TopItems } from '@/types';

const HEADER_ROWS = [0.5, 0.5, 0.5];

const LETTERBOXD_ROWS = 5;

type Spot = Record<Columns, [col: number, row: number]>;

// A scrapbook on whole cells: each piece's top-left cell per column count, a row between pieces stacked in the same
// columns. Basketball, running and games never touch; a photo, books, Spotify or Letterboxd always sits between them.
const LAYOUT = {
    couple: { 9: [1, 1], 5: [1, 1], 3: [1, 1] },
    basketball: { 9: [6, 1], 5: [3, 5], 3: [1, 4] },
    running: { 9: [1, 5], 5: [3, 17], 3: [1, 20] },
    spotify: { 9: [7, 6], 5: [1, 10], 3: [1, 9] },
    bunnies: { 9: [4, 7], 5: [2, 22], 3: [1, 25] },
    books: { 9: [1, 10], 5: [3, 26], 3: [1, 29] },
    letterboxd: { 9: [4, 12], 5: [1, 29], 3: [1, 32] },
    joel: { 9: [8, 13], 5: [4, 11], 3: [2, 16] },
    games: { 9: [1, 13], 5: [2, 35], 3: [1, 38] },
} satisfies Record<string, Spot>;

// Each piece floats half a gutter inside its cells, so neighbours stand a gutter apart and the gridlines run down the
// middle of every gap. A module is 3 cells wide, so its own cells shrink by a third of the gutter to fit. The photo
// lightbox opens inside the grid as popovers, which keep their own centring.
const SCRAPBOOK_GUTTER =
    '[--gutter:16px] sm:[--gutter:24px] [--page-cell:var(--cell)] [&>:not([popover])]:m-[calc(var(--gutter)/2)] [&>:not([popover])]:[--cell:calc(var(--page-cell)_-_var(--gutter)_/_3)]';

/** The scrapbook's height in cells, down to the end of its lowest piece. */
const SCRAPBOOK_ROWS: Record<Columns, number> = { 9: 16, 5: 37, 3: 40 };

const at = (spot: Spot) => ({
    col: perColumns((cols) => spot[cols][0]),
    row: perColumns((cols) => spot[cols][1]),
});

const sum = (rows: number[]) => rows.reduce((total, size) => total + size, 0);

/** Every feed is deferred, so it's undefined at first, and null when its service is off or can't be reached. */
type MeProps = {
    reviews?: Review[];
    spotify?: TopItems | null;
    jazz?: JazzGames | null;
    running?: RunningData | null;
    books?: Shelf | null;
    games?: GameLibrary | null;
};

export default function Me() {
    const { reviews, spotify, jazz, running, books, games } = usePage<MeProps>().props;

    // The footer is 2 cells below the scrapbook, and gridline N is N - 0.5 cells down.
    const gridlineRows = perColumns((cols) => sum(HEADER_ROWS) + SCRAPBOOK_ROWS[cols] + 2 + 0.5);

    return (
        <div className="relative min-h-dvh overflow-x-clip text-foreground">
            <div className="absolute inset-0 -z-20 bg-background" />
            <Gridlines cols={PAGE_COLUMNS} rows={gridlineRows} extendedRows={[1, 2]} />

            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
            >
                Skip to main content
            </a>

            <main id="main-content" className="relative z-10">
                <div className="centered-column [--cols:3] sm:[--cols:5] wide:[--cols:9]">
                    <Grid cols={PAGE_COLUMNS} rows={HEADER_ROWS}>
                        <BackCell
                            data-job-part="nav"
                            col={1}
                            row={1}
                            href="/"
                            label="Back"
                            onClick={onPlainClick(closePage)}
                        />
                        {/* The homepage's column, so the `{ more about me }` heading slides straight up into it. */}
                        <Cell
                            data-page-part="header"
                            col={perColumns((cols) => (cols - 3) / 2 + 1)}
                            row={2}
                            colSpan={3}
                            stroke="t r b l"
                            surface
                            className="flex items-center px-3"
                        >
                            <h1 tabIndex={-1} className="outline-none font-title text-xl font-bold text-balance">
                                {'{ more about me }'}
                            </h1>
                        </Cell>
                    </Grid>

                    <div data-page-part="content">
                        <Grid
                            cols={PAGE_COLUMNS}
                            rows={perColumns((cols) => SCRAPBOOK_ROWS[cols])}
                            className={SCRAPBOOK_GUTTER}
                        >
                            <Photos
                                placements={{
                                    'emmy-and-joel': at(LAYOUT.couple),
                                    joel: at(LAYOUT.joel),
                                    bunnies: at(LAYOUT.bunnies),
                                }}
                            />
                            <Basketball placement={at(LAYOUT.basketball)} jazz={jazz} />
                            <Cell {...at(LAYOUT.spotify)} colSpan={3} rowSpan={SPOTIFY_ROWS}>
                                <Spotify spotify={spotify} />
                            </Cell>
                            <Running placement={at(LAYOUT.running)} running={running} />
                            <Cell {...at(LAYOUT.letterboxd)} colSpan={3} rowSpan={LETTERBOXD_ROWS}>
                                <Letterboxd reviews={reviews} />
                            </Cell>
                            <Books placement={at(LAYOUT.books)} books={books} />
                            <Games placement={at(LAYOUT.games)} games={games} />
                        </Grid>
                    </div>
                </div>

                <FooterSection socialLinks={SOCIAL_LINKS} />
            </main>
        </div>
    );
}
