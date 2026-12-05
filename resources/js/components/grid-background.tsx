import { centeredColumn } from '@/lib/grid';
import { cn } from '@/lib/utils';

type GridBackgroundProps = {
    rows?: number;
    extendedRows?: number[];
    cellSize?: number;
    firstRowHeight?: number;
};

const GRIDLINE = 'absolute border-dashed border-[color:var(--gridline-color)]';

// Content strokes are 2px and centred on cell boundaries (see `-m-px` on bordered cells), so each
// gridline is a single 1px line drawn just inside its boundary, where any stroke on it fully covers it.
export const GridBackground = ({
    rows = 18,
    extendedRows = [],
    cellSize = 123,
    firstRowHeight,
}: GridBackgroundProps) => {
    const firstRow = firstRowHeight ?? cellSize;
    const columnWidth = cellSize * 3;
    const rowTop = (row: number) => (row === 0 ? 0 : firstRow + (row - 1) * cellSize);
    const gridHeight = rowTop(rows);

    const columnLines = [0, cellSize, cellSize * 2, columnWidth - 1];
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

            <div className="relative" style={{ ...centeredColumn(columnWidth), height: gridHeight }}>
                {columnLines.map((left) => (
                    <div key={`column-${left}`} className={cn(GRIDLINE, 'inset-y-0 border-l')} style={{ left }} />
                ))}
                {rowLines.map((row) => (
                    <div
                        key={`row-${row}`}
                        className={cn(GRIDLINE, 'inset-x-0 border-t')}
                        style={{ top: row === rows ? gridHeight - 1 : rowTop(row) }}
                    />
                ))}
            </div>
        </div>
    );
};
