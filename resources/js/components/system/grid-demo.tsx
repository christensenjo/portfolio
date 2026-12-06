import { useState, type ComponentProps } from 'react';

import { Cell, Grid } from '@/components/grid';
import type { Columns } from '@/hooks/use-columns';
import { Chip, InstallCommand, Label } from '@/components/system/parts';

type Stroke = ComponentProps<typeof Cell>['stroke'];

const SIDES = ['t', 'r', 'b', 'l'] as const;

export const gridDemoRows = (cols: Columns) => (cols === 9 ? [0.5, 0.5, 1, 1, 1] : [0.5, 0.5, 1, 1, 1, 1, 1, 1]);

/** A live Cell on the page's own gridlines: toggle its stroke sides and surface and watch the JSX follow. */
export const GridDemo = ({ cols }: { cols: Columns }) => {
    const [sides, setSides] = useState<string[]>([...SIDES]);
    const [surface, setSurface] = useState(true);

    const stroke = SIDES.filter((side) => sides.includes(side)).join(' ');
    const wide = cols === 9;
    const demoCols = wide ? 5 : cols;
    const cellCol = cols === 3 ? 1 : 2;

    const toggleSide = (side: string, pressed: boolean) =>
        setSides((current) => (pressed ? [...current, side] : current.filter((other) => other !== side)));

    const code = [
        `<Grid cols={${demoCols}} rows={${wide ? 3 : 2}}>`,
        `  <Cell col={${cellCol}} row={1} colSpan={2} rowSpan={2}${stroke ? `\n        stroke="${stroke}"` : ''}${surface ? ' surface' : ''} />`,
        '</Grid>',
    ].join('\n');

    return (
        <>
            <Grid cols={demoCols} rows={wide ? 3 : 2} col={1} row={3} colSpan={demoCols} rowSpan={wide ? 3 : 2}>
                <Cell
                    col={cellCol}
                    row={1}
                    colSpan={2}
                    rowSpan={2}
                    stroke={(stroke || undefined) as Stroke}
                    surface={surface}
                    className="relative"
                >
                    <Label className="absolute top-2 left-2.5">{`col={${cellCol}} row={1}`}</Label>
                </Cell>
            </Grid>

            <Cell
                col={wide ? 6 : 1}
                row={wide ? 3 : 5}
                colSpan={wide ? 4 : cols}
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
                col={wide ? 6 : 1}
                row={wide ? 4 : 6}
                colSpan={wide ? 4 : cols}
                stroke="r b l"
                surface
                className="overflow-auto px-4 py-3"
            >
                <pre aria-live="polite" className="font-mono text-[13px] leading-5 whitespace-pre-wrap">
                    {code}
                </pre>
            </Cell>

            <Cell
                col={wide ? 6 : 1}
                row={wide ? 5 : 7}
                colSpan={wide ? 4 : cols}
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
