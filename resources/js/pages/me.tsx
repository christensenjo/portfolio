import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { BackCell } from '@/components/back-cell';
import { FooterSection } from '@/components/footer-section';
import { Cell, Grid, Gridlines } from '@/components/grid';
import { Hobbies, hobbyRows, type HobbyFeeds } from '@/components/me/hobbies';
import { Letterboxd } from '@/components/me/letterboxd';
import { photoRows, Photos } from '@/components/me/photos';
import { Spotify, SPOTIFY_ROWS } from '@/components/me/spotify';
import type { PassionId } from '@/components/passions';
import { closePage, onPlainClick } from '@/lib/job-morph';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';
import { SOCIAL_LINKS } from '@/lib/social-links';
import type { Review, TopItems } from '@/types';

const HEADER_ROWS = [0.5, 0.5, 0.5];

const LETTERBOXD_ROWS = 5;

type GroupPlacement = { rows: (cols: Columns) => number } & Record<Columns, [col: number, row: number]>;

// The scrapbook's groups, on whole cells: a group's [column, row] per column count, with a row between groups.
const PHOTOS: GroupPlacement = { rows: photoRows, 9: [1, 1], 5: [1, 1], 3: [1, 1] };
const HOBBIES: GroupPlacement = { rows: hobbyRows, 9: [1, 5], 5: [1, 8], 3: [1, 10] };
const LETTERBOXD: GroupPlacement = { rows: () => LETTERBOXD_ROWS, 9: [6, 11], 5: [1, 21], 3: [1, 23] };
const SPOTIFY: GroupPlacement = { rows: () => SPOTIFY_ROWS, 9: [2, 10], 5: [3, 27], 3: [1, 29] };

/** The scrapbook's height in cells, down to the end of its lowest group. */
const scrapbookRows = (groups: GroupPlacement[]) => (cols: Columns) =>
    Math.max(...groups.map((group) => group[cols][1] - 1 + group.rows(cols)));

const sum = (rows: number[]) => rows.reduce((total, size) => total + size, 0);

type GroupProps = { placement: GroupPlacement; full?: boolean; part?: `passion-${PassionId}`; children: ReactNode };

/** A group keeps its own 3-column layout, placed whole on the page grid. A `full` one follows the page's columns. */
const Group = ({ placement, full, part, children }: GroupProps) => (
    <Cell
        data-page-part={part}
        col={perColumns((cols) => placement[cols][0])}
        row={perColumns((cols) => placement[cols][1])}
        colSpan={full ? PAGE_COLUMNS : 3}
        rowSpan={perColumns(placement.rows)}
    >
        {children}
    </Cell>
);

type MeProps = { reviews?: Review[]; spotify?: TopItems | null } & HobbyFeeds;

export default function Me() {
    const { reviews, spotify, jazz, running, books, games } = usePage<MeProps>().props;

    // Spotify's space is held while it loads, so nothing jumps, and given up once it's known to be missing.
    const rows = scrapbookRows([PHOTOS, HOBBIES, LETTERBOXD, ...(spotify === null ? [] : [SPOTIFY])]);
    // The footer is 2 cells below the scrapbook, and gridline N is N - 0.5 cells down.
    const gridlineRows = perColumns((cols) => sum(HEADER_ROWS) + rows(cols) + 2 + 0.5);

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
                        <Grid cols={PAGE_COLUMNS} rows={perColumns(rows)}>
                            <Group placement={PHOTOS} full part="passion-family">
                                <div
                                    id="family"
                                    tabIndex={-1}
                                    className="h-full scroll-mt-16 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                >
                                    <Photos />
                                </div>
                            </Group>
                            <Group placement={HOBBIES} full>
                                <Hobbies jazz={jazz} running={running} books={books} games={games} />
                            </Group>
                            <Group placement={LETTERBOXD}>
                                <Letterboxd reviews={reviews} />
                            </Group>
                            {spotify && (
                                <Group placement={SPOTIFY}>
                                    <Spotify spotify={spotify} />
                                </Group>
                            )}
                        </Grid>
                    </div>
                </div>

                <FooterSection socialLinks={SOCIAL_LINKS} />
            </main>
        </div>
    );
}
