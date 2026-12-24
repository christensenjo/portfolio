import type { CSSProperties, ReactNode, Ref } from 'react';

import { cn } from '@/lib/utils';

// The cell is odd, so a half-cell is 61px or 62px. Offsets are measured from a gridline: a run that ends
// on a half takes `--cell-half`, one that starts on a half takes `--cell-half-other`, so pairs land on gridlines.
const cellLength = (start: number, end: number) => {
    const startsOnHalf = start % 1 !== 0;
    const endsOnHalf = end % 1 !== 0;
    const cells = Math.floor(end) - Math.ceil(start) + (startsOnHalf && endsOnHalf ? 1 : 0);
    const terms: string[] = [];
    if (cells > 0) terms.push(cells === 1 ? 'var(--cell)' : `var(--cell) * ${cells}`);
    if (startsOnHalf && !endsOnHalf) terms.push('var(--cell-half-other)');
    if (endsOnHalf && !startsOnHalf) terms.push('var(--cell-half)');

    if (terms.length === 0) return '0px';
    return terms.length === 1 && cells <= 1 ? terms[0] : `calc(${terms.join(' + ')})`;
};

const rowTracks = (rows: number | number[]) => {
    const sizes = typeof rows === 'number' ? Array<number>(rows).fill(1) : rows;
    let start = 0;

    return sizes
        .map((size) => {
            const track = cellLength(start, start + size);
            start += size;
            return track;
        })
        .join(' ');
};

export const BREAKPOINTS = ['base', 'sm', 'wide'] as const;

export type Breakpoint = (typeof BREAKPOINTS)[number];

/** One value at every width, or one per breakpoint: `base`, `sm` from 640px, and `wide` from 1152px. */
export type Responsive<T> = T | Record<Breakpoint, T>;

const isPerBreakpoint = <T,>(value: Responsive<T>): value is Record<Breakpoint, T> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const at = <T,>(value: Responsive<T>, breakpoint: Breakpoint): T =>
    isPerBreakpoint(value) ? value[breakpoint] : value;

/** Shows its children at one breakpoint only. */
export const VISIBLE_AT: Record<Breakpoint, string> = {
    base: 'contents sm:hidden',
    sm: 'hidden sm:contents wide:hidden',
    wide: 'hidden wide:contents',
};

// Responsive values become one custom property per breakpoint, picked by these classes in CSS, so the server HTML
// is laid out for every width and nothing reflows on hydration.
const RESPONSIVE_PLACEMENT =
    '[grid-column:var(--grid-column-base)] [grid-row:var(--grid-row-base)] sm:[grid-column:var(--grid-column-sm)] sm:[grid-row:var(--grid-row-sm)] wide:[grid-column:var(--grid-column-wide)] wide:[grid-row:var(--grid-row-wide)]';

const RESPONSIVE_TRACKS =
    '[grid-template-columns:var(--grid-template-columns-base)] [grid-template-rows:var(--grid-template-rows-base)] sm:[grid-template-columns:var(--grid-template-columns-sm)] sm:[grid-template-rows:var(--grid-template-rows-sm)] wide:[grid-template-columns:var(--grid-template-columns-wide)] wide:[grid-template-rows:var(--grid-template-rows-wide)]';

type Declarations = Record<string, string>;

const kebab = (property: string) => property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** Inline declarations for one breakpoint, or custom properties for every breakpoint when any value varies. */
const responsiveStyle = (values: Responsive<unknown>[], declarations: (breakpoint: Breakpoint) => Declarations) => {
    if (!values.some(isPerBreakpoint)) return { responsive: false, style: declarations('base') };

    const style = Object.fromEntries(
        BREAKPOINTS.flatMap((breakpoint) =>
            Object.entries(declarations(breakpoint)).map(([property, value]) => [
                `--${kebab(property)}-${breakpoint}`,
                value,
            ]),
        ),
    );

    return { responsive: true, style };
};

export type Placement = {
    col: Responsive<number>;
    row: Responsive<number>;
    colSpan?: Responsive<number>;
    rowSpan?: Responsive<number>;
};

const placement = ({ col, row, colSpan = 1, rowSpan = 1 }: Placement) => {
    const { responsive, style } = responsiveStyle([col, row, colSpan, rowSpan], (breakpoint) => ({
        gridColumn: `${at(col, breakpoint)} / span ${at(colSpan, breakpoint)}`,
        gridRow: `${at(row, breakpoint)} / span ${at(rowSpan, breakpoint)}`,
    }));

    return { className: responsive ? RESPONSIVE_PLACEMENT : undefined, style: style as CSSProperties };
};

type GridProps = (Placement | { [K in keyof Placement]?: never }) & {
    cols: Responsive<number>;
    /** Row sizes in cell units (multiples of 0.5), or a count of whole-cell rows. The grid starts on a gridline. */
    rows: Responsive<number | number[]>;
    className?: string;
    children?: ReactNode;
    /** Marks the grid as part of the job morph (see `lib/job-morph.ts`). */
    'data-job-part'?: string;
};

/** A grid in cell units. Give it a placement when it nests inside another grid. */
export const Grid = ({ cols, rows, className, children, 'data-job-part': morph, ...gridPlacement }: GridProps) => {
    const placed = gridPlacement.col !== undefined ? placement(gridPlacement) : null;
    const tracks = responsiveStyle([cols, rows], (breakpoint) => ({
        gridTemplateColumns: `repeat(${at(cols, breakpoint)}, var(--cell))`,
        gridTemplateRows: rowTracks(at(rows, breakpoint)),
    }));

    return (
        <div
            data-job-part={morph}
            className={cn('relative grid', placed?.className, tracks.responsive && RESPONSIVE_TRACKS, className)}
            style={{ ...placed?.style, ...(tracks.style as CSSProperties) }}
        >
            {children}
        </div>
    );
};

type Side = 't' | 'r' | 'b' | 'l';

type Stroke = Side | `${Side} ${Side}` | `${Side} ${Side} ${Side}` | `${Side} ${Side} ${Side} ${Side}`;

const STROKE_SIDES: Record<Side, string> = {
    t: 'border-t-(length:--stroke)',
    r: 'border-r-(length:--stroke)',
    b: 'border-b-(length:--stroke)',
    l: 'border-l-(length:--stroke)',
};

type CellProps = Placement & {
    /** Sides that get the stroke, centred on the cell boundary so neighbouring strokes and gridlines coincide. */
    stroke?: Stroke;
    /** Fill the cell with the page background so it sits above the gridlines. */
    surface?: boolean;
    className?: string;
    children?: ReactNode;
    ref?: Ref<HTMLDivElement>;
    /** Marks the cell as part of the job morph (see `lib/job-morph.ts`). */
    'data-job-part'?: string;
    /** Marks the cell as part of the morph between the homepage and /system or /me (see `lib/job-morph.ts`). */
    'data-page-part'?: 'corner' | 'content' | 'header' | `passion-${string}`;
};

export const Cell = ({
    stroke,
    surface,
    className,
    children,
    ref,
    'data-job-part': morph,
    'data-page-part': pageMorph,
    ...cellPlacement
}: CellProps) => {
    const sides = stroke ? (stroke.split(' ') as Side[]) : [];
    const placed = placement(cellPlacement);

    return (
        <div
            ref={ref}
            data-job-part={morph}
            data-page-part={pageMorph}
            className={cn(
                sides.length > 0 && '-m-[calc(var(--stroke)/2)] border-border',
                sides.map((side) => STROKE_SIDES[side]),
                surface && 'bg-background',
                placed.className,
                className,
            )}
            style={placed.style}
        >
            {children}
        </div>
    );
};

type GridlinesProps = {
    /** Columns in the centred column; it sets `--cols` for `centered-column`. */
    cols?: Responsive<number>;
    rows?: Responsive<number>;
    extendedRows?: Responsive<number[]>;
};

const GRIDLINE = 'absolute border-dashed border-gridline';

// The page grid opens with a half-row, so gridline N sits N - 0.5 cells down.
const gridlineTop = (row: number) => (row === 0 ? '0px' : cellLength(0, row - 0.5));

// Strokes are 2px and centred on cell boundaries, so each gridline is a single 1px line drawn just inside
// its boundary, where any stroke on it fully covers it.
export const Gridlines = ({ cols = 3, rows = 18, extendedRows = [] }: GridlinesProps) => {
    if (![cols, rows, extendedRows].some(isPerBreakpoint)) {
        return <GridlineSet cols={at(cols, 'base')} rows={at(rows, 'base')} extendedRows={at(extendedRows, 'base')} />;
    }

    return BREAKPOINTS.map((breakpoint) => (
        <div key={breakpoint} className={VISIBLE_AT[breakpoint]}>
            <GridlineSet
                cols={at(cols, breakpoint)}
                rows={at(rows, breakpoint)}
                extendedRows={at(extendedRows, breakpoint)}
            />
        </div>
    ));
};

const GridlineSet = ({ cols, rows, extendedRows }: { cols: number; rows: number; extendedRows: number[] }) => {
    const columnLines = Array.from({ length: cols + 1 }, (_, col) =>
        col === cols ? `calc(var(--cell) * ${cols} - 1px)` : cellLength(0, col),
    );
    const rowLines = Array.from({ length: rows + 1 }, (_, row) => row).filter((row) => !extendedRows.includes(row));

    return (
        <div className="pointer-events-none absolute inset-0 -z-10">
            {extendedRows.map((row) => (
                <div
                    key={`extended-${row}`}
                    className={cn(GRIDLINE, 'inset-x-0 border-t')}
                    style={{ top: gridlineTop(row) }}
                />
            ))}

            <div
                className="relative centered-column"
                style={{ '--cols': cols, height: gridlineTop(rows) } as CSSProperties}
            >
                {columnLines.map((left) => (
                    <div key={`column-${left}`} className={cn(GRIDLINE, 'inset-y-0 border-l')} style={{ left }} />
                ))}
                {rowLines.map((row) => (
                    <div
                        key={`row-${row}`}
                        className={cn(GRIDLINE, 'inset-x-0 border-t')}
                        style={{ top: row === rows ? 'calc(100% - 1px)' : gridlineTop(row) }}
                    />
                ))}
            </div>
        </div>
    );
};
