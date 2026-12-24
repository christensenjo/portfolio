import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { BackCell } from '@/components/back-cell';
import { FooterSection } from '@/components/footer-section';
import { Cell, Grid, Gridlines } from '@/components/grid';
import { Hobbies } from '@/components/me/hobbies';
import { Letterboxd } from '@/components/me/letterboxd';
import { Photos } from '@/components/me/photos';
import { Spotify } from '@/components/me/spotify';
import type { PassionId } from '@/components/passions';
import { Placeholder } from '@/components/placeholder';
import { closePage, onPlainClick } from '@/lib/job-morph';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';
import { SOCIAL_LINKS } from '@/lib/social-links';
import type { Review, TopItems } from '@/types';

const HEADER_ROWS = [0.5, 1, 0.5, 0.5];

// The scrapbook is laid out in half-rows, a group's [column, row] per column count. A group starting on an odd
// half-row sits on a gridline.
type GroupPlacement = { rows: number } & Record<Columns, [col: number, row: number]>;

const GROUPS = {
    photos: { rows: 4, 9: [1, 1], 5: [1, 1], 3: [1, 1] },
    hobbies: { rows: 2, 9: [5, 3], 5: [3, 7], 3: [1, 7] },
    letterboxd: { rows: 10, 9: [7, 7], 5: [1, 11], 3: [1, 11] },
    spotify: { rows: 4, 9: [2, 9], 5: [3, 23], 3: [1, 23] },
} satisfies Record<string, GroupPlacement>;

/** Half-rows in the scrapbook: groups spread across 9 columns, and stack in reading order below that. */
const scrapbookRows = (cols: Columns) => (cols === 9 ? 16 : 26);

const sum = (rows: number[]) => rows.reduce((total, size) => total + size, 0);

type GroupProps = { placement: GroupPlacement; part?: `passion-${PassionId}`; children: ReactNode };

/** A group keeps its own 3-column layout, placed whole on the page grid. */
const Group = ({ placement, part, children }: GroupProps) => (
    <Cell
        data-page-part={part}
        col={perColumns((cols) => placement[cols][0])}
        row={perColumns((cols) => placement[cols][1])}
        colSpan={3}
        rowSpan={placement.rows}
    >
        {children}
    </Cell>
);

export default function Me() {
    const { reviews, spotify } = usePage<{ reviews?: Review[]; spotify?: TopItems | null }>().props;
    const gridlineRows = perColumns((cols) => sum(HEADER_ROWS) + scrapbookRows(cols) / 2 + 1.5);

    return (
        <div className="relative min-h-dvh overflow-x-clip text-foreground">
            <div className="absolute inset-0 -z-20 bg-background" />
            <Gridlines cols={PAGE_COLUMNS} rows={gridlineRows} extendedRows={[1, 3]} />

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
                            row={3}
                            colSpan={3}
                            stroke="t r b l"
                            surface
                            className="flex items-center px-3"
                        >
                            <h1 tabIndex={-1} className="outline-none font-title text-xl font-bold text-balance">
                                {'{ '}
                                <Placeholder>page header</Placeholder>
                                {' }'}
                            </h1>
                        </Cell>
                    </Grid>

                    <div data-page-part="content">
                        <Grid
                            cols={PAGE_COLUMNS}
                            rows={perColumns((cols) => Array<number>(scrapbookRows(cols)).fill(0.5))}
                        >
                            <Group placement={GROUPS.photos} part="passion-family">
                                <div
                                    id="family"
                                    tabIndex={-1}
                                    className="h-full scroll-mt-16 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                >
                                    <Photos />
                                </div>
                            </Group>
                            <Group placement={GROUPS.hobbies}>
                                <Hobbies />
                            </Group>
                            <Group placement={GROUPS.letterboxd}>
                                <Letterboxd reviews={reviews} />
                            </Group>
                            {/* Without Spotify its space stays empty, so nothing jumps when it loads. */}
                            <Group placement={GROUPS.spotify}>{spotify && <Spotify spotify={spotify} />}</Group>
                        </Grid>
                    </div>
                </div>

                <FooterSection socialLinks={SOCIAL_LINKS} />
            </main>
        </div>
    );
}
