import { useState, type ComponentProps } from 'react';

import { Cell, Grid } from '@/components/grid';
import { ByColumns, Chip, InstallCommand, Label, perColumns, type Columns } from '@/components/system/parts';

type Stroke = ComponentProps<typeof Cell>['stroke'];

const SIDES = ['t', 'r', 'b', 'l'] as const;

export const gridDemoRows = (cols: Columns) => (cols === 9 ? [0.5, 0.5, 1, 1, 1] : [0.5, 0.5, 1, 1, 1, 1, 1, 1]);

// On the wide grid the demo takes five columns beside the controls; narrower, it takes the full width above them.
const demoCols = (cols: Columns) => (cols === 9 ? 5 : cols);
const demoRows = (cols: Columns) => (cols === 9 ? 3 : 2);
const cellCol = (cols: Columns) => (cols === 3 ? 1 : 2);
const controlsCol = perColumns((cols) => (cols === 9 ? 6 : 1));
const controlsSpan = perColumns((cols) => (cols === 9 ? 4 : cols));
const controlsRow = (offset: number) => perColumns((cols) => (cols === 9 ? 3 : 5) + offset);

/** A live Cell on the page's own gridlines: toggle its stroke sides and surface and watch the JSX follow. */
export const GridDemo = () => {
    const [sides, setSides] = useState<string[]>([...SIDES]);
    const [surface, setSurface] = useState(true);

    const stroke = SIDES.filter((side) => sides.includes(side)).join(' ');

    const toggleSide = (side: string, pressed: boolean) =>
        setSides((current) => (pressed ? [...current, side] : current.filter((other) => other !== side)));

    const code = (cols: Columns) =>
        [
            `<Grid cols={${demoCols(cols)}} rows={${demoRows(cols)}}>`,
            `  <Cell col={${cellCol(cols)}} row={1} colSpan={2} rowSpan={2}${stroke ? `\n        stroke="${stroke}"` : ''}${surface ? ' surface' : ''} />`,
            '</Grid>',
        ].join('\n');

    return (
        <>
            <Grid
                cols={perColumns(demoCols)}
                rows={perColumns(demoRows)}
                col={1}
                row={3}
                colSpan={perColumns(demoCols)}
                rowSpan={perColumns(demoRows)}
            >
                <Cell
                    col={perColumns(cellCol)}
                    row={1}
                    colSpan={2}
                    rowSpan={2}
                    stroke={(stroke || undefined) as Stroke}
                    surface={surface}
                    className="relative"
                >
                    <Label className="absolute top-2 left-2.5">
                        <ByColumns>{(cols) => `col={${cellCol(cols)}} row={1}`}</ByColumns>
                    </Label>
                </Cell>
            </Grid>

            <Cell
                col={controlsCol}
                row={controlsRow(0)}
                colSpan={controlsSpan}
                stroke="t r b l"
                surface
                className="flex flex-col justify-center gap-2.5 px-4"
            >
                <Label>stroke</Label>
                <div className="flex flex-wrap gap-1.5">
                    {SIDES.map((side) => (
                        <Chip
                            key={side}
                            pressed={sides.includes(side)}
                            onPressedChange={(pressed) => toggleSide(side, pressed)}
                        >
                            {side}
                        </Chip>
                    ))}
                    <Chip pressed={surface} onPressedChange={setSurface}>
                        surface
                    </Chip>
                </div>
            </Cell>

            <Cell
                col={controlsCol}
                row={controlsRow(1)}
                colSpan={controlsSpan}
                stroke="r b l"
                surface
                className="overflow-auto px-4 py-3"
            >
                <pre aria-live="polite" className="font-mono text-[13px] leading-5 whitespace-pre-wrap">
                    <ByColumns>{code}</ByColumns>
                </pre>
            </Cell>

            <Cell
                col={controlsCol}
                row={controlsRow(2)}
                colSpan={controlsSpan}
                stroke="r b l"
                surface
                className="flex flex-col justify-center gap-1.5 px-4 py-3"
            >
                <Label>components/grid.tsx</Label>
                <InstallCommand item="grid" />
            </Cell>
        </>
    );
};
