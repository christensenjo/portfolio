import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';

import { Cell, Grid, Gridlines } from '@/components/grid';

// What the server sends: a responsive layout has to be complete in this markup, before any script runs.

describe('Cell', () => {
    it('places itself inline when the placement is the same at every width', () => {
        const html = renderToStaticMarkup(<Cell col={2} row={3} colSpan={2} />);

        expect(html).toContain('style="grid-column:2 / span 2;grid-row:3 / span 1"');
        expect(html).not.toContain('--grid-column');
    });

    it('sends every breakpoint of a responsive placement for CSS to pick from', () => {
        const html = renderToStaticMarkup(
            <Cell col={{ base: 1, sm: 1, wide: 6 }} row={4} colSpan={{ base: 3, sm: 5, wide: 4 }} />,
        );

        expect(html).toContain('--grid-column-base:1 / span 3');
        expect(html).toContain('--grid-column-sm:1 / span 5');
        expect(html).toContain('--grid-column-wide:6 / span 4');
        expect(html).toContain('--grid-row-wide:4 / span 1');
        expect(html).toContain('wide:[grid-column:var(--grid-column-wide)]');
        expect(html).not.toMatch(/[;"]grid-column:/);
    });
});

describe('Grid', () => {
    it('sends tracks for every breakpoint', () => {
        const html = renderToStaticMarkup(
            <Grid cols={{ base: 3, sm: 5, wide: 9 }} rows={{ base: [0.5, 1], sm: [0.5, 1], wide: 2 }} />,
        );

        expect(html).toContain('--grid-template-columns-base:repeat(3, var(--cell))');
        expect(html).toContain('--grid-template-columns-wide:repeat(9, var(--cell))');
        expect(html).toContain('--grid-template-rows-sm:var(--cell-half) var(--cell)');
        expect(html).toContain('--grid-template-rows-wide:var(--cell) var(--cell)');
    });

    it('keeps a fixed grid inline', () => {
        const html = renderToStaticMarkup(<Grid cols={3} rows={2} />);

        expect(html).toContain('grid-template-columns:repeat(3, var(--cell))');
        expect(html).not.toContain('--grid-template');
    });
});

describe('Gridlines', () => {
    it('draws one set per breakpoint when the grid changes with the width', () => {
        const html = renderToStaticMarkup(
            <Gridlines cols={{ base: 3, sm: 5, wide: 9 }} rows={{ base: 30, sm: 26, wide: 20 }} />,
        );
        const sets = html.split(/(?=<div class="(?:contents|hidden) )/).filter(Boolean);
        const columnLines = (set: string) => set.match(/inset-y-0 border-l/g)?.length;

        expect(sets.map((set) => /^<div class="([^"]+)"/.exec(set)?.[1])).toEqual([
            'contents sm:hidden',
            'hidden sm:contents wide:hidden',
            'hidden wide:contents',
        ]);
        expect(sets.map(columnLines)).toEqual([4, 6, 10]);
    });
});
