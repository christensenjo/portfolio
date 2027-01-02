import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

import { Cell } from '@/components/grid';
import { Feed, Hobby, PosterRow, posterLinkClassName, type HobbyPlacement } from '@/components/me/hobby-parts';
import { useMediaQuery } from '@/hooks/use-media-query';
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
        url: 'https://www.goodreads.com/book/show/261043057-dune',
    },
];

type Spine = { left: number; width: number; height: number; bands: number; favorite?: Favorite };

// The scene is drawn at the cell's size, 3 cells by 1.5, in pixels.
const SCENE = { width: 369, height: 184 };
const SHELF = 172;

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

// A pulled-out book stands face out at the shelf's open end, centred on this line.
const STAND = { center: 312, width: 88, height: 132 };

// How long a book takes to come off the shelf and turn, and how far it slides forward first.
const PULL = 750;
const SLIDE = 0.3;

/** A book's cover is two thirds as wide as it is tall, and that's also how deep it sits on the shelf. */
const depthOf = ({ height }: Spine) => Math.round((height * 2) / 3);

// Transforms move the book's centre, so each keeps its spine, or its cover once it's turned, on the shelf's plane.
const onShelf = (spine: Spine) => `translate3d(0px, 0px, ${-depthOf(spine) / 2}px) rotateY(0deg)`;
const slidOut = (spine: Spine) => `translate3d(0px, -8px, ${depthOf(spine) * 0.35}px) rotateY(0deg)`;
const faceOut = (spine: Spine) =>
    `translate3d(${STAND.center - spine.left - spine.width / 2}px, 0px, ${-spine.width / 2}px) rotateY(-90deg)`;

const SpineDrawing = ({ width, height, bands, accent }: Omit<Spine, 'left' | 'favorite'> & { accent?: boolean }) => (
    <>
        <rect width={width} height={height} className={accent ? 'fill-primary' : undefined} />
        {Array.from({ length: bands }, (_, band) => (
            <path key={band} d={`M0 ${12 + band * 6}h${width}M0 ${height - 12 - band * 6}h${width}`} />
        ))}
    </>
);

const faceClassName = 'absolute [backface-visibility:hidden]';
const drawnFaceClassName = `${faceClassName} border-[1.5px] border-foreground`;
// Page edges: a fine line for every few leaves.
const pagesClassName = `${drawnFaceClassName} bg-background bg-[repeating-linear-gradient(to_right,var(--color-gridline)_0_1px,transparent_1px_3px)]`;

/**
 * A favorite as a box with a spine, covers and pages, which slides forward off the shelf and turns to show its cover.
 * It's only a picture: its slot's button and its cover's link do the work.
 */
const Book = ({ spine, out }: { spine: Spine; out: boolean }) => {
    const { left, width, height, favorite } = spine;
    const depth = depthOf(spine);
    const book = useRef<HTMLDivElement>(null);
    const moving = useMediaQuery('(prefers-reduced-motion: no-preference)');
    const wasOut = useRef(out);
    // Off the shelf, or on its way, a book shows its covers and pages; on it, only its spine, like the drawing.
    const [turning, setTurning] = useState(false);
    const runs = useRef(0);
    const sides = out || turning ? '' : 'opacity-0';

    useLayoutEffect(() => {
        if (wasOut.current === out) return;
        wasOut.current = out;
        if (!moving || !book.current?.animate) return;

        const keyframes = out
            ? [
                  { transform: onShelf(spine) },
                  { transform: slidOut(spine), offset: SLIDE },
                  { transform: faceOut(spine) },
              ]
            : [
                  { transform: faceOut(spine) },
                  { transform: slidOut(spine), offset: 1 - SLIDE },
                  { transform: onShelf(spine) },
              ];
        // A newer run replaces one still playing, so only the latest may settle the book.
        const run = ++runs.current;
        setTurning(true);
        book.current.animate(keyframes, { duration: PULL, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' }).onfinish = () => {
            if (run === runs.current) setTurning(false);
        };
    }, [out, moving, spine]);

    return (
        <div
            ref={book}
            aria-hidden="true"
            className={`pointer-events-none absolute [transform-style:preserve-3d] motion-safe:transition-[translate] ${out ? 'z-10' : 'peer-hover:-translate-y-1 peer-focus-visible:-translate-y-1'}`}
            style={{
                left,
                top: SHELF - height,
                width,
                height,
                transform: out ? faceOut(spine) : onShelf(spine),
            }}
        >
            <div className={faceClassName} style={{ inset: 0, transform: `translateZ(${depth / 2}px)` }}>
                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="absolute inset-0 size-full overflow-visible"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                >
                    <SpineDrawing {...spine} accent />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] leading-none tracking-wide text-primary-foreground uppercase [writing-mode:vertical-rl]">
                    {favorite!.spine}
                </span>
            </div>
            <img
                src={favorite!.cover}
                alt=""
                width={230}
                height={345}
                loading="lazy"
                className={`${drawnFaceClassName} max-w-none bg-muted object-cover ${sides}`}
                style={{
                    top: 0,
                    left: (width - depth) / 2,
                    width: depth,
                    height,
                    transform: `rotateY(90deg) translateZ(${width / 2}px)`,
                }}
            />
            <div
                className={`${drawnFaceClassName} bg-primary ${sides}`}
                style={{
                    top: 0,
                    left: (width - depth) / 2,
                    width: depth,
                    height,
                    transform: `rotateY(-90deg) translateZ(${width / 2}px)`,
                }}
            />
            <div
                className={`${pagesClassName} ${sides}`}
                style={{ inset: 0, transform: `rotateY(180deg) translateZ(${depth / 2}px)` }}
            />
            <div
                className={`${pagesClassName} ${sides}`}
                style={{
                    left: 0,
                    top: (height - depth) / 2,
                    width,
                    height: depth,
                    transform: `rotateX(90deg) translateZ(${height / 2}px)`,
                }}
            />
        </div>
    );
};

/** A shelf of books, the last one leaning on the rest, where Joel's favorites come off to show their covers. */
const Bookshelf = () => {
    const [out, setOut] = useState<Favorite | null>(null);
    // The book that's finished coming out, whose cover then links to Goodreads.
    const [shown, setShown] = useState<Favorite | null>(null);
    const moving = useMediaQuery('(prefers-reduced-motion: no-preference)');
    const slots = useRef(new Map<Favorite, HTMLButtonElement>());
    const id = useId();

    useEffect(() => {
        if (!moving || !out) return setShown(out);
        const timer = window.setTimeout(() => setShown(out), PULL);
        return () => window.clearTimeout(timer);
    }, [out, moving]);

    const putBack = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !out) return;
        event.preventDefault();
        slots.current.get(out)?.focus();
        setOut(null);
    };

    return (
        <div
            className="relative"
            style={{ width: SCENE.width, height: SCENE.height, perspective: 900, perspectiveOrigin: '50% 0%' }}
            onKeyDown={putBack}
        >
            <p
                id={`${id}-title`}
                className="absolute top-2 left-3 font-mono text-[11.5px] leading-4 text-muted-foreground"
            >
                favorites
            </p>
            <svg
                viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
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

            <p
                aria-hidden="true"
                className={`pointer-events-none absolute flex items-center justify-center border-(length:--stroke) border-dashed border-gridline px-2 text-center font-mono text-[11.5px] leading-4 text-muted-foreground motion-safe:transition-opacity motion-safe:duration-300 ${out ? 'opacity-0' : 'opacity-100'}`}
                style={{
                    left: STAND.center - STAND.width / 2,
                    top: SHELF - STAND.height,
                    width: STAND.width,
                    height: STAND.height,
                }}
            >
                pull a favorite
            </p>
            <span
                aria-hidden="true"
                className={`pointer-events-none absolute h-3 w-28 -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.28),transparent)] motion-safe:transition-opacity motion-safe:duration-300 ${out ? 'opacity-100 motion-safe:delay-500' : 'opacity-0'}`}
                style={{ left: STAND.center, top: SHELF - 6 }}
            />

            <ul aria-labelledby={`${id}-title`} className="contents">
                {SPINES.map((spine) => {
                    const { favorite, left, width, height } = spine;
                    if (!favorite) return null;
                    const depth = depthOf(spine);
                    const isOut = out === favorite;

                    return (
                        <li key={favorite.title} className="contents">
                            <button
                                ref={(button) => {
                                    if (button) slots.current.set(favorite, button);
                                    else slots.current.delete(favorite);
                                }}
                                type="button"
                                aria-expanded={isOut}
                                aria-controls={`${id}-${favorite.spine}`}
                                onClick={() => setOut(isOut ? null : favorite)}
                                className={`peer absolute z-20 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${isOut ? 'border-(length:--stroke) border-dashed border-gridline' : ''}`}
                                style={{ left, top: SHELF - height, width, height }}
                            >
                                <span className="sr-only">
                                    <span>{favorite.title}</span> by <span>{favorite.author}</span>
                                </span>
                            </button>
                            <Book spine={spine} out={isOut} />
                            <a
                                id={`${id}-${favorite.spine}`}
                                href={favorite.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${favorite.title} by ${favorite.author} on Goodreads`}
                                className={`${posterLinkClassName} absolute z-20 ${isOut && shown === favorite ? '' : 'invisible'}`}
                                style={{ left: STAND.center - depth / 2, top: SHELF - height, width: depth, height }}
                            />
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};
