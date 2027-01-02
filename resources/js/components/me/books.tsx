import { useId, useRef, useState, type KeyboardEvent } from 'react';

import { Cell } from '@/components/grid';
import { Feed, Hobby, PosterRow, posterLinkClassName, type HobbyPlacement } from '@/components/me/hobby-parts';
import { RECENTLY_FINISHED } from '@/lib/recently-finished';

/**
 * Joel's favorites as books on a shelf, each one pulled out to show its cover, over the covers of what he finished
 * lately. The homepage's "fantasy games and books" passion lands here.
 */
export const Books = ({ placement }: { placement: HobbyPlacement }) => (
    <Hobby id="fantasy" name="books" rows={[1.5, 2]} placement={placement}>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface className="overflow-hidden">
            <Bookshelf />
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
            <Feed label="recently finished">
                <PosterRow
                    posters={RECENTLY_FINISHED.map(({ title, author, cover, url }) => ({
                        src: cover,
                        href: url,
                        alt: `${title} by ${author}`,
                        // The cover's alt names the book, so the caption is for sighted readers only.
                        caption: (
                            <div aria-hidden="true">
                                <p className="mt-1.5 line-clamp-2 text-sm leading-tight font-bold">{title}</p>
                                <p className="mt-0.5 line-clamp-2 text-xs leading-tight text-muted-foreground">
                                    {author}
                                </p>
                            </div>
                        ),
                    }))}
                />
            </Feed>
        </Cell>
    </Hobby>
);

type Favorite = { title: string; author: string; spine: string; cover: string; url: string };

const FAVORITES: Favorite[] = [
    {
        title: 'The Fellowship of the Ring',
        author: 'J.R.R. Tolkien',
        spine: 'fellowship',
        cover: '/images/books/the-fellowship-of-the-ring.jpg',
        url: 'https://www.goodreads.com/book/show/3875037-the-fellowship-of-the-ring-the-lord-of-the-rings-1',
    },
    {
        title: 'Range',
        author: 'David Epstein',
        spine: 'range',
        cover: '/images/books/range.jpg',
        url: 'https://www.goodreads.com/book/show/41795733-range',
    },
    {
        title: 'Dune',
        author: 'Frank Herbert',
        spine: 'dune',
        cover: '/images/books/dune.jpg',
        url: 'https://www.goodreads.com/book/show/44767458-dune',
    },
];

type Spine = { left: number; width: number; height: number; bands: number; favorite?: Favorite };

// The scene is drawn at the cell's size, 3 cells by 1.5, so a unit is about a pixel.
const SCENE = { width: 369, height: 184 };
const SHELF = 150;

const SPINES: Spine[] = [
    { left: 12, width: 22, height: 112, bands: 2 },
    { left: 34, width: 28, height: 128, bands: 3, favorite: FAVORITES[0] },
    { left: 62, width: 18, height: 94, bands: 2 },
    { left: 80, width: 18, height: 94, bands: 2 },
    { left: 98, width: 26, height: 118, bands: 2, favorite: FAVORITES[1] },
    { left: 124, width: 32, height: 132, bands: 2 },
    { left: 156, width: 24, height: 110, bands: 3, favorite: FAVORITES[2] },
    { left: 180, width: 22, height: 100, bands: 1 },
];

// The leaning book stands on its bottom-left corner, tipped until its spine meets the last book's top corner.
const LEAN_DEGREES = 16;
const LAST = SPINES[SPINES.length - 1];
const LEAN_FOOT = LAST.left + LAST.width + LAST.height * Math.tan((LEAN_DEGREES * Math.PI) / 180);

// A pulled-out book stands face out at the shelf's open end.
const STAND = { left: 268, width: 88, height: 132 };

const across = (units: number) => `${(units / SCENE.width) * 100}%`;
const down = (units: number) => `${(units / SCENE.height) * 100}%`;

const standBox = {
    left: across(STAND.left),
    top: down(SHELF - STAND.height),
    width: across(STAND.width),
    height: down(STAND.height),
};

const SpineDrawing = ({ width, height, bands, accent }: Omit<Spine, 'left' | 'favorite'> & { accent?: boolean }) => (
    <>
        <rect width={width} height={height} className={accent ? 'fill-primary' : undefined} />
        {Array.from({ length: bands }, (_, band) => (
            <path key={band} d={`M0 ${12 + band * 6}h${width}M0 ${height - 12 - band * 6}h${width}`} />
        ))}
    </>
);

/** A shelf of books, the last one leaning on the rest, where Joel's favorites come out to show their covers. */
const Bookshelf = () => {
    const [out, setOut] = useState<Favorite | null>(null);
    const spines = useRef(new Map<Favorite, HTMLButtonElement>());
    const stand = useId();

    const putBack = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !out) return;
        event.preventDefault();
        spines.current.get(out)?.focus();
        setOut(null);
    };

    return (
        <div className="relative size-full" onKeyDown={putBack}>
            <svg
                viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
            >
                {SPINES.filter((spine) => !spine.favorite).map(({ left, ...spine }) => (
                    <g key={left} transform={`translate(${left} ${SHELF - spine.height})`}>
                        <SpineDrawing {...spine} />
                    </g>
                ))}
                <g transform={`rotate(-${LEAN_DEGREES} ${LEAN_FOOT} ${SHELF})`}>
                    <rect x={LEAN_FOOT} y={SHELF - 108} width="22" height="108" />
                    <path d={`M${LEAN_FOOT} ${SHELF - 96}h22M${LEAN_FOOT} ${SHELF - 12}h22`} />
                </g>
                <path d={`M0 ${SHELF}H${SCENE.width}M0 ${SHELF + 6}H${SCENE.width}`} />
            </svg>

            <ul aria-labelledby={`${stand}-plaque`} className="contents">
                {SPINES.flatMap(({ favorite, left, ...spine }) =>
                    favorite ? (
                        <li key={favorite.title} className="contents">
                            <button
                                ref={(button) => {
                                    if (button) spines.current.set(favorite, button);
                                    else spines.current.delete(favorite);
                                }}
                                type="button"
                                aria-expanded={out === favorite}
                                aria-controls={`${stand}-${favorite.spine}`}
                                onClick={() => setOut(out === favorite ? null : favorite)}
                                className={`group absolute cursor-pointer outline-none motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out ${out === favorite ? '-translate-y-4.5' : 'hover:-translate-y-1 focus-visible:-translate-y-1'}`}
                                style={{
                                    left: across(left),
                                    top: down(SHELF - spine.height),
                                    width: across(spine.width),
                                    height: down(spine.height),
                                }}
                            >
                                <svg
                                    viewBox={`0 0 ${spine.width} ${spine.height}`}
                                    preserveAspectRatio="none"
                                    className="absolute inset-0 size-full overflow-visible"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    aria-hidden="true"
                                >
                                    <SpineDrawing {...spine} accent />
                                </svg>
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 flex items-center justify-center font-mono text-[10px] leading-none tracking-wide text-primary-foreground uppercase [writing-mode:vertical-rl]"
                                >
                                    {favorite.spine}
                                </span>
                                <span className="sr-only">
                                    <span>{favorite.title}</span> by <span>{favorite.author}</span>
                                </span>
                                <span
                                    aria-hidden="true"
                                    className="absolute -inset-1 border-2 border-ring opacity-0 group-focus-visible:opacity-100"
                                />
                            </button>
                            <a
                                id={`${stand}-${favorite.spine}`}
                                href={favorite.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={standBox}
                                className={`${posterLinkClassName} absolute motion-safe:transition-[opacity,translate,visibility,border-color] motion-safe:duration-300 motion-safe:ease-out ${out === favorite ? 'visible translate-x-0 opacity-100 motion-safe:delay-100' : 'invisible -translate-x-6 opacity-0'}`}
                            >
                                <img
                                    src={favorite.cover}
                                    alt={`${favorite.title} by ${favorite.author} on Goodreads`}
                                    width={230}
                                    height={345}
                                    loading="lazy"
                                    className="size-full bg-muted object-cover"
                                />
                            </a>
                        </li>
                    ) : (
                        []
                    ),
                )}
            </ul>

            <p
                aria-hidden="true"
                style={standBox}
                className={`pointer-events-none absolute flex items-center justify-center border-(length:--stroke) border-dashed border-gridline px-2 text-center font-mono text-[11.5px] leading-4 text-muted-foreground motion-safe:transition-opacity motion-safe:duration-300 ${out ? 'opacity-0' : 'opacity-100'}`}
            >
                pull a favorite
            </p>

            <p
                id={`${stand}-plaque`}
                className="absolute border-[1.5px] border-foreground px-1.5 font-mono text-[11.5px] leading-4 text-muted-foreground"
                style={{ left: across(34), top: down(SHELF + 10) }}
            >
                favorites
            </p>
        </div>
    );
};
