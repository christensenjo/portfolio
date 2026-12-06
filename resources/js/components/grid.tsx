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

export type Placement = {
    col: number;
    row: number;
    colSpan?: number;
    rowSpan?: number;
};

const placementStyle = ({ col, row, colSpan = 1, rowSpan = 1 }: Placement) => ({
    gridColumn: `${col} / span ${colSpan}`,
    gridRow: `${row} / span ${rowSpan}`,
});

type GridProps = (Placement | { [K in keyof Placement]?: never }) & {
    cols: number;
    /** Row sizes in cell units (multiples of 0.5), or a count of whole-cell rows. The grid starts on a gridline. */
    rows: number | number[];
    className?: string;
    children?: ReactNode;
    /** Marks the grid as part of the job morph (see `lib/job-morph.ts`). */
    'data-job-part'?: string;
};

/** A grid in cell units. Give it a placement when it nests inside another grid. */
export const Grid = ({ cols, rows, className, children, 'data-job-part': morph, ...placement }: GridProps) => (
    <div
        data-job-part={morph}
        className={cn('relative grid', className)}
        style={{
            ...(placement.col !== undefined ? placementStyle(placement) : {}),
            gridTemplateColumns: `repeat(${cols}, var(--cell))`,
            gridTemplateRows: rowTracks(rows),
        }}
    >
        {children}
    </div>
);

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
};

export const Cell = ({
    stroke,
    surface,
    className,
    children,
    ref,
    'data-job-part': morph,
    ...placement
}: CellProps) => {
    const sides = stroke ? (stroke.split(' ') as Side[]) : [];

    return (
        <div
            ref={ref}
            data-job-part={morph}
            className={cn(
                sides.length > 0 && '-m-[calc(var(--stroke)/2)] border-border',
                sides.map((side) => STROKE_SIDES[side]),
                surface && 'bg-background',
                className,
            )}
            style={placementStyle(placement)}
        >
            {children}
        </div>
    );
};

type GridlinesProps = {
    /** Columns in the centred column; it sets `--cols` for `centered-column`. */
    cols?: number;
    rows?: number;
    extendedRows?: number[];
};

const GRIDLINE = 'absolute border-dashed border-gridline';

// The page grid opens with a half-row, so gridline N sits N - 0.5 cells down.
const gridlineTop = (row: number) => (row === 0 ? '0px' : cellLength(0, row - 0.5));

// Strokes are 2px and centred on cell boundaries, so each gridline is a single 1px line drawn just inside
// its boundary, where any stroke on it fully covers it.
export const Gridlines = ({ cols = 3, rows = 18, extendedRows = [] }: GridlinesProps) => {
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
