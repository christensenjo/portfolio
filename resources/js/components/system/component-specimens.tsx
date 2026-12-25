import { Fragment, type ReactNode } from 'react';

import { Cell } from '@/components/grid';
import { InstallCommand, Label } from '@/components/system/parts';
import { ThemeIcons } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, linkClassName } from '@/components/ui/text-link';
import { Toggle } from '@/components/ui/toggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';
import { cn } from '@/lib/utils';

type State = { label: string; specimen: ReactNode };

type Specimen = {
    item: string;
    title: string;
    file: string;
    /** Rows each scheme's strip takes on the wide grid. */
    span: number;
    states: State[];
};

const NAV_LINKS = ['{work}', '{more about me}', '/system'];

// Open popups sit in the browser's top layer, outside any strip, so the open panel and the tip are drawn
// in place with the same classes as `NavigationMenuContent` and `TooltipContent`...
const NavMenuSpecimen = ({ state }: { state: 'closed' | 'hover' | 'open' }) => (
    <div
        className={cn(
            'relative h-cell-half w-cell border-(length:--stroke) border-t-0 border-border',
            state === 'open' && 'self-start',
        )}
    >
        <span
            className={cn(
                'flex h-full w-full items-center pl-4 text-lg',
                state !== 'closed' && 'bg-foreground text-background',
            )}
        >
            {'<?'}
        </span>
        {state === 'open' && (
            <ul className="absolute top-[calc(100%+8px)] left-[calc(var(--stroke)/-2)] z-10 grid w-48 gap-2 border-(length:--stroke) border-border bg-background p-3 text-left text-sm text-foreground">
                {NAV_LINKS.map((label) => (
                    <li key={label}>{label}</li>
                ))}
            </ul>
        )}
    </div>
);

const OpenTooltipContent = () => (
    <span className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 border-(length:--stroke) border-border bg-background px-2 py-1 text-sm whitespace-nowrap text-foreground">
        Tooltip
    </span>
);

const TooltipSpecimen = ({ focused = false }: { focused?: boolean }) => (
    <span
        className={cn(
            'relative font-title font-bold',
            focused && 'rounded-sm ring-2 ring-ring ring-offset-2 ring-offset-background',
        )}
    >
        Role @ Company
        <OpenTooltipContent />
    </span>
);

const SPECIMENS: Specimen[] = [
    {
        item: 'badge',
        title: 'Badge',
        file: 'components/ui/badge.tsx',
        span: 1,
        states: [
            { label: 'variant="outline"', specimen: <Badge variant="outline">Badge</Badge> },
            { label: 'variant="solid"', specimen: <Badge variant="solid">Badge</Badge> },
            { label: 'variant="subtle"', specimen: <Badge variant="subtle">Badge</Badge> },
        ],
    },
    {
        item: 'toggle',
        title: 'Toggle',
        file: 'components/ui/toggle.tsx',
        span: 1,
        states: [
            { label: 'default', specimen: <ToggleSpecimen /> },
            { label: ':hover', specimen: <ToggleSpecimen className="text-primary-text" /> },
            { label: ':focus-visible', specimen: <ToggleSpecimen className="ring-2 ring-ring" /> },
            { label: 'data-pressed', specimen: <ToggleSpecimen pressed /> },
        ],
    },
    {
        item: 'navigation-menu',
        title: 'Navigation Menu',
        file: 'components/ui/navigation-menu.tsx',
        span: 2,
        states: [
            { label: 'closed', specimen: <NavMenuSpecimen state="closed" /> },
            { label: ':hover', specimen: <NavMenuSpecimen state="hover" /> },
            { label: 'data-popup-open', specimen: <NavMenuSpecimen state="open" /> },
        ],
    },
    {
        item: 'tooltip',
        title: 'Tooltip',
        file: 'components/ui/tooltip.tsx',
        span: 1,
        states: [
            {
                label: 'default',
                specimen: (
                    <Tooltip>
                        <TooltipTrigger className="font-title font-bold">Role @ Company</TooltipTrigger>
                        <TooltipContent>Tooltip</TooltipContent>
                    </Tooltip>
                ),
            },
            { label: ':hover (delay)', specimen: <TooltipSpecimen /> },
            { label: ':focus-visible', specimen: <TooltipSpecimen focused /> },
            { label: 'reduced motion', specimen: <span className="text-xs">no scale, fade only</span> },
        ],
    },
    {
        item: 'text-link',
        title: 'Text Link',
        file: 'components/ui/text-link.tsx',
        span: 1,
        states: [
            { label: 'default', specimen: <LinkSpecimen /> },
            { label: ':hover', specimen: <LinkSpecimen className="text-primary-text" /> },
            { label: ':focus-visible', specimen: <LinkSpecimen className="text-primary-text ring-2 ring-ring" /> },
            {
                label: 'external',
                specimen: (
                    <ExternalLink href="https://github.com/christensenjo">
                        <span>
                            /<span className="font-bold">github</span>
                        </span>
                    </ExternalLink>
                ),
            },
        ],
    },
];

// Every link: the text colour at rest and the accent on hover and focus. Links off the site add the accent ↗,
// except where an icon or a picture already marks them (social links, posters, whole-row links) or a grid has no room.
function LinkSpecimen({ className }: { className?: string }) {
    return (
        <a href="#components" className={cn(linkClassName, className)}>
            /<span className="font-bold">system</span>
        </a>
    );
}

function ToggleSpecimen({ pressed = false, className }: { pressed?: boolean; className?: string }) {
    return (
        <Toggle aria-label="Dark theme" pressed={pressed} className={cn('p-3', className)}>
            <ThemeIcons />
        </Toggle>
    );
}

// Wide: a light and a dark strip beside the name. Narrow: the name on its own row, then the page's scheme only.
const blockRows = ({ span }: Specimen, cols: Columns) => (cols === 9 ? span * 2 : 1 + span * 2);

export const componentRows = (cols: Columns) => [
    0.5,
    0.5,
    ...SPECIMENS.flatMap((specimen) => Array<number>(blockRows(specimen, cols)).fill(1)),
];

const startRow = (index: number, cols: Columns) =>
    3 + SPECIMENS.slice(0, index).reduce((rows, specimen) => rows + blockRows(specimen, cols), 0);

/** Each `ui/*` part in every state: side by side in both schemes on the wide grid, stacked in the page's scheme below it. */
export const ComponentSpecimens = () =>
    SPECIMENS.map((specimen, index) => {
        const start = startRow(index, 9);

        return (
            <Fragment key={specimen.item}>
                <Cell
                    col={1}
                    row={perColumns((cols) => startRow(index, cols))}
                    colSpan={PAGE_COLUMNS}
                    stroke="t r b l"
                    surface
                    className="px-4 py-3 wide:hidden"
                >
                    <NameBlock specimen={specimen} />
                </Cell>
                <Cell
                    col={1}
                    row={perColumns((cols) => startRow(index, cols) + 1)}
                    colSpan={PAGE_COLUMNS}
                    rowSpan={specimen.span * 2}
                    stroke="r b l"
                    surface
                    className="wide:hidden"
                >
                    <StateStrip states={specimen.states} vertical />
                </Cell>

                <Cell
                    col={1}
                    row={start}
                    colSpan={2}
                    rowSpan={specimen.span * 2}
                    stroke="t r b l"
                    surface
                    className="hidden px-4 py-3 wide:block"
                >
                    <NameBlock specimen={specimen} withFile />
                </Cell>
                <Cell
                    col={3}
                    row={start}
                    colSpan={7}
                    rowSpan={specimen.span}
                    stroke="t r b"
                    surface
                    className="hidden wide:block"
                >
                    <StateStrip states={specimen.states} scheme="light" />
                </Cell>
                <Cell
                    col={3}
                    row={start + specimen.span}
                    colSpan={7}
                    rowSpan={specimen.span}
                    stroke="r b"
                    surface
                    className="hidden wide:block"
                >
                    <StateStrip states={specimen.states} scheme="dark" />
                </Cell>
            </Fragment>
        );
    });

const NameBlock = ({ specimen, withFile = false }: { specimen: Specimen; withFile?: boolean }) => (
    <div className="flex h-full flex-col justify-between gap-2">
        <div>
            <h3 className="font-title text-2xl leading-7 font-bold">{specimen.title}</h3>
            {withFile && <Label className="mt-1 block">{specimen.file}</Label>}
        </div>
        <InstallCommand item={specimen.item} />
    </div>
);

// Specimens are pictures of states, so they're inert: no focus stops or duplicate controls for assistive tech.
// Without a `scheme`, a strip follows the page's, which the server can't know.
const StateStrip = ({
    states,
    scheme,
    vertical = false,
}: {
    states: State[];
    scheme?: 'light' | 'dark';
    vertical?: boolean;
}) => (
    <div
        inert
        className={cn(
            'flex h-full bg-background text-foreground',
            scheme === 'dark' && 'dark',
            scheme === 'light' && 'scheme-light',
            vertical && 'flex-col',
        )}
    >
        {states.map(({ label, specimen }) => (
            <div
                key={label}
                className={cn(
                    'flex min-w-0 flex-1 border-dashed border-gridline',
                    vertical
                        ? 'flex-row items-center justify-between gap-4 px-3 py-1.5 not-first:border-t'
                        : 'flex-col justify-between px-3 py-2.5 not-first:border-l',
                )}
            >
                {vertical && <Label>{label}</Label>}
                <div className={cn('relative flex flex-1 items-center', vertical ? 'justify-end' : 'justify-center')}>
                    {specimen}
                </div>
                {!vertical && <Label>{label}</Label>}
            </div>
        ))}
        {scheme && (
            <div className="flex w-18 shrink-0 items-center justify-center border-l border-dashed border-gridline">
                <Label className="rotate-180 [writing-mode:vertical-rl]">{scheme}</Label>
            </div>
        )}
    </div>
);
