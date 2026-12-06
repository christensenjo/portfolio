import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';

import { Cell, Grid } from '@/components/grid';
import { PageNavigation } from '@/components/page-navigation';
import { AccentDot, chipClassName, Placeholder } from '@/components/system/parts';
import { ThemeToggle } from '@/components/theme-toggle';
import { primaryOptions, useTheme, type AccentName } from '@/hooks/use-theme';
import type { Columns } from '@/hooks/use-columns';
import { cn } from '@/lib/utils';

export type SectionLink = { id: string; label: string };

export const HEADER_ROWS = [0.5, 1, 1, 1];

export const SystemHeader = ({ cols, sections }: { cols: Columns; sections: SectionLink[] }) => (
    <Grid cols={cols} rows={HEADER_ROWS}>
        <PageNavigation
            col={1}
            row={1}
            links={[
                ...sections.map((section) => ({ href: `#${section.id}`, label: section.label })),
                { href: '/', label: '/' },
            ]}
        />

        <Cell col={cols} row={1} rowSpan={2} stroke="r b l" surface className="flex flex-col justify-between pb-3">
            <div className="flex justify-end">
                <ThemeToggle />
            </div>
            <AccentPicker />
        </Cell>

        <Cell
            col={cols === 9 ? 2 : 1}
            row={3}
            colSpan={cols === 9 ? 5 : cols}
            rowSpan={2}
            stroke="t r b l"
            surface
            className="flex flex-col justify-between px-[18px] pt-3.5 pb-4"
        >
            <h1
                className={cn(
                    'font-title font-bold',
                    cols === 3 ? 'text-[72px] leading-[72px]' : 'text-[132px] leading-[120px]',
                )}
            >
                /system
            </h1>
            <p>
                <Placeholder>one-line intro to the design system</Placeholder>
            </p>
        </Cell>

        {cols === 9 && (
            <Cell col={7} row={3} colSpan={2} rowSpan={2} stroke="t r b" surface className="px-4">
                <nav aria-label="PLACEHOLDER: sections" className="flex h-full flex-col justify-center gap-1">
                    {sections.map((section, index) => (
                        <a
                            key={section.id}
                            href={`#${section.id}`}
                            className="flex justify-between rounded-sm font-mono text-[13px] leading-5 transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span>{section.label}</span>
                            <span className="text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
                        </a>
                    ))}
                </nav>
            </Cell>
        )}
    </Grid>
);

/** Sets `data-accent` on the page, so every component below re-renders in that accent. */
const AccentPicker = () => {
    const { primary, setAccent } = useTheme();

    return (
        <SegmentedControl
            aria-label="data-accent"
            orientation="vertical"
            value={primary.name}
            onValueChange={(next) => setAccent(next as AccentName)}
            className="flex flex-col gap-1.5 px-2.5"
        >
            {primaryOptions.map(({ name }) => (
                <SegmentedControlItem
                    key={name}
                    value={name}
                    className={cn(
                        chipClassName,
                        'w-full cursor-pointer justify-between transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    )}
                >
                    {name}
                    <AccentDot accent={name} />
                </SegmentedControlItem>
            ))}
        </SegmentedControl>
    );
};
