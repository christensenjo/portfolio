import type { CSSProperties } from 'react';

import { Cell } from '@/components/grid';
import { Placeholder } from '@/components/placeholder';
import { Chip, Label } from '@/components/system/parts';
import { Badge } from '@/components/ui/badge';
import { primaryOptions, useTheme } from '@/hooks/use-theme';
import { perColumns, type Columns } from '@/lib/page-columns';

export const accentRows = (cols: Columns) => (cols === 9 ? [0.5, 0.5, 1, 1] : [0.5, 0.5, 1, 1, 1, 1, 1, 1]);

/** One card per `data-accent` theme, each scoping `--primary` to its accent. */
export const AccentCards = () => {
    const { primary, setAccent } = useTheme();

    return primaryOptions.map(({ name }, index) => (
        <Cell
            key={name}
            col={perColumns((cols) => (cols === 9 ? 1 + index * 3 : 1))}
            row={perColumns((cols) => (cols === 9 ? 3 : 3 + index * 2))}
            colSpan={perColumns((cols) => (cols === 9 ? 3 : cols))}
            rowSpan={2}
            stroke="t r b l"
            surface
        >
            <div
                className="flex h-full flex-col justify-between px-4 py-3.5"
                style={
                    {
                        '--primary': `var(--primary-${name})`,
                        '--primary-text': `var(--primary-${name}-text)`,
                    } as CSSProperties
                }
            >
                <div className="flex items-start justify-between">
                    <div>
                        <p className="font-title text-[40px] leading-10 font-bold text-primary-text">{name}</p>
                        <Label className="mt-2 block">{`data-accent="${name}"`}</Label>
                    </div>
                    <Chip pressed={primary.name === name} onPressedChange={() => setAccent(name)}>
                        {name}
                    </Chip>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="solid">solid</Badge>
                    <Badge>outline</Badge>
                    <a
                        href="#accents"
                        className="rounded-sm text-sm text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <Placeholder className="text-primary-text">link</Placeholder>
                    </a>
                </div>

                <div aria-hidden="true" className="flex h-[22px] border-(length:--stroke) border-border">
                    <i className="flex-3 bg-primary" />
                    <i className="flex-1 bg-foreground" />
                    <i className="flex-1 bg-background" />
                </div>
            </div>
        </Cell>
    ));
};
