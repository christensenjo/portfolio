import type { ReactNode } from 'react';

import { Cell, Grid, type Placement } from '@/components/grid';
import { PASSIONS, type PassionId } from '@/components/passions';
import { ExternalLink } from '@/components/ui/text-link';

export type HobbyPlacement = Pick<Placement, 'col' | 'row'>;

type HobbyProps = {
    /** Its element id, which a homepage passion links to when it's one of theirs. */
    id: Exclude<PassionId, 'family'> | 'games';
    name: string;
    /** The rows under its name, in cells. It takes whole cells on the page, so a half left over stays empty. */
    rows: number[];
    placement: HobbyPlacement;
    /** Where the hobby lives elsewhere, at the end of its name's row. */
    link?: ReactNode;
    children: ReactNode;
};

const NAME_ROWS = 0.5;

/** A hobby: 3 columns of cells under its name. */
export const Hobby = ({ id, name, rows, placement, link, children }: HobbyProps) => (
    <Cell
        {...placement}
        data-page-part={PASSIONS.some((passion) => passion.id === id) ? `passion-${id}` : undefined}
        colSpan={3}
        rowSpan={Math.ceil(NAME_ROWS + rows.reduce((total, size) => total + size, 0))}
    >
        <div
            id={id}
            tabIndex={-1}
            className="h-full scroll-mt-16 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
            <Grid cols={3} rows={[NAME_ROWS, ...rows]}>
                <Cell
                    col={1}
                    row={1}
                    colSpan={3}
                    stroke="t r b l"
                    surface
                    className="flex items-center justify-between gap-3 px-3"
                >
                    <p className="font-title text-xl font-bold">{name}</p>
                    {link}
                </Cell>
                {children}
            </Grid>
        </div>
    </Cell>
);

/** A link out in the "/spotify" and "/letterboxd" style. */
export const SlashLink = ({ href, name }: { href: string; name: string }) => (
    <ExternalLink href={href} className="text-base">
        <span>
            /<span className="font-bold">{name}</span>
        </span>
    </ExternalLink>
);

/** A feed or its drawing in two cells, and Joel's favorites, which need no feed, in the third. */
export const WithFavorites = ({ favorites, children }: { favorites: ReactNode; children: ReactNode }) => (
    <div className="grid h-full grid-cols-[1fr_calc(var(--cell)-var(--stroke)/2)]">
        <div className="min-w-0 overflow-hidden">{children}</div>
        <div className="flex min-h-0 flex-col gap-2 border-l border-dashed border-gridline px-3 pt-2 pb-3">
            <p className="font-mono text-[11.5px] leading-4 text-muted-foreground">favorites</p>
            {favorites}
        </div>
    </div>
);

export type Poster = {
    src: string;
    /** Empty when a caption already names it. */
    alt: string;
    href?: string;
    caption?: ReactNode;
};

const frameClassName = 'block border-(length:--stroke) border-border';

/** Four covers in a row, at the size of the Letterboxd top 4, each optionally linked and captioned. */
export const PosterRow = ({ posters }: { posters: Poster[] }) => (
    <ul className="grid min-w-0 grid-cols-4 gap-2">
        {posters.map(({ src, alt, href, caption }) => {
            const image = (
                <img
                    src={src}
                    alt={alt}
                    width={230}
                    height={345}
                    loading="lazy"
                    className="aspect-2/3 w-full bg-muted object-cover"
                />
            );
            return (
                <li key={src} className="min-w-0">
                    {href ? (
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${frameClassName} transition-colors hover:border-primary focus-visible:border-primary focus-visible:outline-none`}
                        >
                            {image}
                        </a>
                    ) : (
                        <span className={frameClassName}>{image}</span>
                    )}
                    {caption}
                </li>
            );
        })}
    </ul>
);

export const Feed = ({ label, link, children }: { label: string; link?: ReactNode; children: ReactNode }) => (
    <div className="grid h-full grid-rows-[auto_1fr] gap-2 px-3 pt-2 pb-3">
        <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate font-mono text-[11.5px] leading-4 text-muted-foreground">{label}</p>
            {link}
        </div>
        {children}
    </div>
);
