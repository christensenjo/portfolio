import { cn } from '@/lib/utils';

type GridBackgroundProps = {
    rows?: number;
    extendedRows?: number[];
};

const GRIDLINE = 'absolute border-dashed border-gridline';

// The first row is a half-row, so row N starts half a cell plus N - 1 cells down.
const rowTop = (row: number) => (row === 0 ? '0px' : `calc(var(--cell-half) + ${row - 1} * var(--cell))`);

// Content strokes are 2px and centred on cell boundaries (see `-m-px` on bordered cells), so each
// gridline is a single 1px line drawn just inside its boundary, where any stroke on it fully covers it.
export const GridBackground = ({ rows = 18, extendedRows = [] }: GridBackgroundProps) => {
    const columnLines = ['0px', 'var(--cell)', 'calc(var(--cell) * 2)', 'calc(var(--cell) * 3 - 1px)'];
    const rowLines = Array.from({ length: rows + 1 }, (_, row) => row).filter((row) => !extendedRows.includes(row));

    return (
        <div className="pointer-events-none absolute inset-0 -z-10">
            {extendedRows.map((row) => (
                <div
                    key={`extended-${row}`}
                    className={cn(GRIDLINE, 'inset-x-0 border-t')}
                    style={{ top: rowTop(row) }}
                />
            ))}

            <div className="relative centered-column" style={{ height: rowTop(rows) }}>
                {columnLines.map((left) => (
                    <div key={`column-${left}`} className={cn(GRIDLINE, 'inset-y-0 border-l')} style={{ left }} />
                ))}
                {rowLines.map((row) => (
                    <div
                        key={`row-${row}`}
                        className={cn(GRIDLINE, 'inset-x-0 border-t')}
                        style={{ top: row === rows ? 'calc(100% - 1px)' : rowTop(row) }}
                    />
                ))}
            </div>
        </div>
    );
};
