import type { ReactNode } from 'react';

import { Cell, Grid, type Placement } from '@/components/grid';
import { PASSIONS, type PassionId } from '@/components/passions';

export type HobbyPlacement = Pick<Placement, 'col' | 'row'>;

type HobbyProps = {
    id: Exclude<PassionId, 'family'>;
    placement: HobbyPlacement;
    /** Where the hobby lives elsewhere, at the end of its name's row. */
    link?: ReactNode;
    children: ReactNode;
};

// Its name on a half-row, a picture on one and a half, and details on two.
const ROWS = [0.5, 1.5, 2];

export const HOBBY_ROWS = 4;

/** A hobby: 3 columns of cells under its name. Each is a homepage passion's target. */
export const Hobby = ({ id, placement, link, children }: HobbyProps) => (
    <Cell {...placement} data-page-part={`passion-${id}`} colSpan={3} rowSpan={HOBBY_ROWS}>
        <div
            id={id}
            tabIndex={-1}
            className="h-full scroll-mt-16 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
            <Grid cols={3} rows={ROWS}>
                <Cell
                    col={1}
                    row={1}
                    colSpan={3}
                    stroke="t r b l"
                    surface
                    className="flex items-center justify-between gap-3 px-3"
                >
                    <p className="font-title text-xl font-bold">
                        {PASSIONS.find((passion) => passion.id === id)?.label}
                    </p>
                    {link}
                </Cell>
                {children}
            </Grid>
        </div>
    </Cell>
);

/** A link out in the "/spotify" and "/letterboxd" style. */
export const SlashLink = ({ href, name }: { href: string; name: string }) => (
    <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-base transition-colors outline-none hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring"
    >
        /<span className="font-bold">{name}</span>
    </a>
);

/** What a feed's cell shows without data: a drawing, labelled once the feed is known to be missing. */
export const EmptyFeed = ({ name, settled, children }: { name: string; settled: boolean; children: ReactNode }) => (
    <div className="relative h-full overflow-hidden">
        {children}
        {settled && (
            <p className="absolute right-1.5 bottom-1.5 bg-background px-1.5 py-0.5 font-mono text-[11.5px] leading-4 text-muted-foreground">
                {name} isn’t connected right now
            </p>
        )}
    </div>
);
