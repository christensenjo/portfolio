import type { ReactNode } from 'react';

import { Cell } from '@/components/grid';
import { EmptyFeed, Hobby, SlashLink, type HobbyPlacement } from '@/components/me/hobby-parts';
import type { Book, Game, GameLibrary, Shelf } from '@/types';

type FantasyProps = {
    placement: HobbyPlacement;
    /** Both are deferred: undefined until they load, and null when there's nothing to show. */
    books?: Shelf | null;
    games?: GameLibrary | null;
};

/** What Joel is reading, over what he's playing. */
export const Fantasy = ({ placement, books, games }: FantasyProps) => (
    <Hobby id="fantasy" placement={placement}>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            {books ? (
                <Feed
                    label={books.name === 'read' ? 'recently read' : books.name.replaceAll('-', ' ')}
                    link={<SlashLink href={books.profile} name="goodreads" />}
                >
                    <ul className="grid min-h-0 grid-cols-2 gap-3">
                        {books.books.map((book) => (
                            <BookItem key={book.url} book={book} />
                        ))}
                    </ul>
                </Feed>
            ) : (
                <EmptyFeed name="goodreads" settled={books === null}>
                    <Bookshelf />
                </EmptyFeed>
            )}
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
            {games ? (
                <Feed
                    label={games.recent ? 'recently played' : 'most played'}
                    link={<SlashLink href={games.profile} name="steam" />}
                >
                    <ul className="flex min-h-0 flex-col gap-2">
                        {games.games.map((game) => (
                            <GameItem key={game.id} game={game} />
                        ))}
                    </ul>
                </Feed>
            ) : (
                <EmptyFeed name="steam" settled={games === null}>
                    <Dungeon />
                </EmptyFeed>
            )}
        </Cell>
    </Hobby>
);

const Feed = ({ label, link, children }: { label: string; link: ReactNode; children: ReactNode }) => (
    <div className="grid h-full grid-rows-[auto_1fr] gap-2 px-3 pt-2 pb-3">
        <div className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-[11.5px] leading-4 text-muted-foreground">{label}</p>
            {link}
        </div>
        {children}
    </div>
);

const coverClassName = 'aspect-2/3 w-18 shrink-0 self-start border-(length:--stroke) border-border';

const BookItem = ({ book }: { book: Book }) => (
    <li className="min-w-0">
        <a
            href={book.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            {book.cover ? (
                <img
                    src={book.cover}
                    alt=""
                    width={72}
                    height={108}
                    loading="lazy"
                    className={`${coverClassName} object-cover`}
                />
            ) : (
                <span aria-hidden className={`${coverClassName} bg-muted`} />
            )}
            <span className="min-w-0 text-sm leading-tight">
                <span className="line-clamp-4 font-bold break-words transition-colors group-hover:text-primary-text">
                    {book.title}
                </span>
                <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{book.author}</span>
                {book.rating !== null && (
                    <span
                        className="mt-1 block text-xs text-primary-text"
                        role="img"
                        aria-label={`${book.rating} out of 5 stars`}
                    >
                        {'★'.repeat(book.rating)}
                    </span>
                )}
            </span>
        </a>
    </li>
);

const GameItem = ({ game }: { game: Game }) => (
    <li>
        <a
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <img
                src={game.image}
                alt=""
                width={460}
                height={215}
                loading="lazy"
                className="aspect-460/215 w-30 shrink-0 border-(length:--stroke) border-border bg-muted object-cover"
            />
            <span className="min-w-0 text-sm leading-snug">
                <span className="line-clamp-2 font-bold transition-colors group-hover:text-primary-text">
                    {game.name}
                </span>
                <span className="block text-xs text-muted-foreground tabular-nums">
                    {game.recent_hours !== null && `${game.recent_hours.toLocaleString('en-US')} h lately · `}
                    {game.hours.toLocaleString('en-US')} h total
                </span>
            </span>
        </a>
    </li>
);

type Spine = { left: number; width: number; height: number; bands: number; accent?: boolean };

const SPINES: Spine[] = [
    { left: 24, width: 22, height: 118, bands: 2 },
    { left: 46, width: 15, height: 104, bands: 1 },
    { left: 61, width: 30, height: 132, bands: 3, accent: true },
    { left: 91, width: 18, height: 96, bands: 2 },
    { left: 109, width: 18, height: 96, bands: 2 },
    { left: 127, width: 18, height: 96, bands: 2 },
    { left: 145, width: 26, height: 124, bands: 1 },
    { left: 171, width: 14, height: 110, bands: 1 },
    { left: 185, width: 34, height: 138, bands: 2 },
    { left: 219, width: 20, height: 114, bands: 3, accent: true },
    { left: 239, width: 24, height: 100, bands: 1 },
];

const SHELF = 146;

/** A shelf of untitled books, the last one leaning on the rest. */
const Bookshelf = () => (
    <svg
        viewBox="0 0 367 182"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
    >
        {SPINES.map(({ left, width, height, bands, accent }) => (
            <g key={left} transform={`translate(${left} ${SHELF - height})`}>
                <rect width={width} height={height} className={accent ? 'fill-primary' : undefined} />
                {Array.from({ length: bands }, (_, band) => (
                    <path key={band} d={`M0 ${12 + band * 6}h${width}M0 ${height - 12 - band * 6}h${width}`} />
                ))}
            </g>
        ))}
        {/* Tipped about its bottom-right corner until its top-left one meets the last book. */}
        <g transform={`rotate(-14 311 ${SHELF})`}>
            <rect x="289" y={SHELF - 108} width="22" height="108" />
            <path d={`M289 ${SHELF - 96}h22M289 ${SHELF - 12}h22`} />
        </g>
        <path d={`M0 ${SHELF}H367M0 ${SHELF + 6}H367`} />
    </svg>
);

/** A dungeon map on 16px tiles: four rooms and their corridors, with a route from the stairs to the summoning circle. */
const Dungeon = () => (
    <svg
        viewBox="0 0 367 244"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
    >
        <defs>
            <pattern id="dungeon-tiles" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M16 0H0V16" className="stroke-gridline" />
            </pattern>
        </defs>
        <path
            d="M32 32H128V64H208V32H336V112H288V144H336V208H208V176H128V208H32V128H64V112H32ZM128 80V112H80V128H128V160H208V144H272V112H208V80Z"
            fill="url(#dungeon-tiles)"
            fillRule="evenodd"
            strokeWidth="2"
            strokeLinejoin="round"
        />
        <g strokeWidth="1.5">
            <path d="M44 140v24M50 140v24M56 140v24M62 140v24M68 140v24" />
            <circle cx="272" cy="72" r="24" />
            <path d="M272 48L292.8 84H251.2Z" className="fill-primary" />
            <path d="M296 168l16 16M312 168l-16 16" strokeWidth="3" />
        </g>
        <path
            d="M72 152V72H240"
            className="stroke-primary"
            strokeWidth="3"
            strokeDasharray="1 7"
            strokeLinecap="round"
        />
    </svg>
);
