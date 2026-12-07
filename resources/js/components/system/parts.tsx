import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { BREAKPOINTS, Cell, VISIBLE_AT, type Breakpoint, type Responsive } from '@/components/grid';
import { Toggle } from '@/components/ui/toggle';
import { cn } from '@/lib/utils';

/** The page grid's column count: 3 below `sm`, 5 from `sm`, 9 from `wide`. */
export type Columns = 3 | 5 | 9;

const COLUMNS: Record<Breakpoint, Columns> = { base: 3, sm: 5, wide: 9 };

/** A responsive value worked out from the page grid's column count at each breakpoint. */
export const perColumns = <T,>(value: (cols: Columns) => T): Responsive<T> => ({
    base: value(COLUMNS.base),
    sm: value(COLUMNS.sm),
    wide: value(COLUMNS.wide),
});

export const PAGE_COLUMNS = perColumns((cols) => cols);

/** Inline text that differs with the page grid's column count; only the current one is shown or read. */
export const ByColumns = ({ children }: { children: (cols: Columns) => ReactNode }) =>
    BREAKPOINTS.map((breakpoint) => (
        <span key={breakpoint} className={VISIBLE_AT[breakpoint]}>
            {children(COLUMNS[breakpoint])}
        </span>
    ));

export const REGISTRY_URL = 'https://joelchristensen.dev/r';

const installCommand = (item: string) => `npx shadcn add ${REGISTRY_URL}/${item}.json`;

/** Copy Joel hasn't written yet: visible, and easy to find with a search for PLACEHOLDER. */
export const Placeholder = ({ children, className }: { children: ReactNode; className?: string }) => (
    <span className={cn('text-muted-foreground italic', className)}>PLACEHOLDER: {children}</span>
);

export const Label = ({ children, className }: { children: ReactNode; className?: string }) => (
    <span className={cn('font-mono text-[11.5px] leading-4 text-muted-foreground', className)}>{children}</span>
);

/** The half-row heading that opens each section, in the homepage's `{ work }` style. */
export const SectionHeading = ({ id, name, note }: { id: string; name: ReactNode; note: ReactNode }) => (
    <Cell
        col={1}
        row={1}
        colSpan={PAGE_COLUMNS}
        stroke="t r b l"
        surface
        className="flex items-center justify-between gap-4 px-3"
    >
        <h2 id={id} className="font-title text-xl font-bold text-balance">
            {'{ '}
            {name}
            {' }'}
        </h2>
        <span className="text-sm max-sm:hidden">{note}</span>
    </Cell>
);

export const chipClassName =
    'inline-flex h-7 min-w-7 items-center justify-center gap-1.5 rounded-sm border-(length:--stroke) border-border px-2 font-mono text-[13px] leading-none font-medium data-checked:bg-foreground data-checked:text-background data-checked:hover:text-background data-pressed:bg-foreground data-pressed:text-background data-pressed:hover:text-background';

/** A pressable chip: the styled Toggle with a stroke, inverted while pressed. */
export const Chip = ({ className, ...props }: ComponentProps<typeof Toggle>) => (
    <Toggle className={cn(chipClassName, className)} {...props} />
);

export const AccentDot = ({ accent }: { accent: string }) => (
    <i aria-hidden="true" className="size-2.5 rounded-full" style={{ background: `var(--primary-${accent})` }} />
);

const ClipboardIcon = () => (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
);

const CheckIcon = () => (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M20 6 9 17l-5-5" />
    </svg>
);

/** `$ npx shadcn add …` with a copy button that confirms for a moment. */
export const InstallCommand = ({ item, className }: { item: string; className?: string }) => {
    const command = installCommand(item);
    const [copied, setCopied] = useState(false);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(command);
        } catch {
            return;
        }

        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1400);
    };

    return (
        <div className={cn('flex min-w-0 items-center gap-2', className)}>
            <code className="min-w-0 flex-1 font-mono text-xs leading-[18px] wrap-anywhere">
                <span className="text-muted-foreground select-none">$ </span>
                {command}
            </code>
            <button
                type="button"
                onClick={copy}
                aria-label="PLACEHOLDER: copy command"
                className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
                {copied ? <CheckIcon /> : <ClipboardIcon />}
            </button>
            <span className="sr-only" aria-live="polite">
                {copied ? 'PLACEHOLDER: copied' : ''}
            </span>
        </div>
    );
};
