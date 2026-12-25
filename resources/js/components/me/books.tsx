import { Cell } from '@/components/grid';
import { Feed, Hobby, SlashLink, WithFavorites, type HobbyPlacement } from '@/components/me/hobby-parts';
import { linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { Book, Shelf } from '@/types';

// Short enough to share a row with "/goodreads" in two cells.
const SHELF_LABELS: Record<string, string> = { read: 'recently read', 'currently-reading': 'reading now' };

const FAVORITE_BOOKS = [
    { title: 'The Fellowship of the Ring', author: 'J.R.R. Tolkien' },
    { title: 'Range', author: 'David Epstein' },
    { title: 'Dune', author: 'Frank Herbert' },
];

/** What Joel is reading, beside his favorites. The homepage's "fantasy games and books" passion lands here. */
export const Books = ({ placement, books }: { placement: HobbyPlacement; books?: Shelf | null }) => (
    <Hobby id="fantasy" name="books" rows={[1.5]} placement={placement}>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <WithFavorites
                favorites={
                    <ul className="flex flex-col gap-1.5">
                        {FAVORITE_BOOKS.map(({ title, author }) => (
                            <li key={title} className="text-xs leading-tight">
                                <span className="block font-bold">{title}</span>
                                <span className="text-muted-foreground">{author}</span>
                            </li>
                        ))}
                    </ul>
                }
            >
                {books ? (
                    <Feed
                        label={SHELF_LABELS[books.name] ?? books.name.replaceAll('-', ' ')}
                        link={<SlashLink href={books.profile} name="goodreads" />}
                    >
                        <ul className="flex min-h-0 flex-col gap-2">
                            {books.books.map((book) => (
                                <BookItem key={book.url} book={book} />
                            ))}
                        </ul>
                    </Feed>
                ) : (
                    <Bookshelf />
                )}
            </WithFavorites>
        </Cell>
    </Hobby>
);

const coverClassName = 'aspect-2/3 w-10 shrink-0 self-start border-(length:--stroke) border-border';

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
                    width={40}
                    height={60}
                    loading="lazy"
                    className={`${coverClassName} object-cover`}
                />
            ) : (
                <span aria-hidden className={`${coverClassName} bg-muted`} />
            )}
            <span className="min-w-0 text-sm leading-tight">
                <span className={cn(linkTitleClassName, 'line-clamp-2 font-bold break-words')}>{book.title}</span>
                <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{book.author}</span>
                {book.rating !== null && (
                    <span
                        className="mt-0.5 block text-xs text-primary-text"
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

type Spine = { left: number; width: number; height: number; bands: number; accent?: boolean };

const SPINES: Spine[] = [
    { left: 14, width: 22, height: 118, bands: 2 },
    { left: 36, width: 30, height: 132, bands: 3, accent: true },
    { left: 66, width: 18, height: 96, bands: 2 },
    { left: 84, width: 18, height: 96, bands: 2 },
    { left: 102, width: 34, height: 138, bands: 2 },
    { left: 136, width: 20, height: 114, bands: 3, accent: true },
    { left: 156, width: 24, height: 100, bands: 1 },
];

const SHELF = 146;

// The leaning book stands on its bottom-left corner, tipped until its spine meets the last book's top corner.
const LEAN_DEGREES = 16;
const LEAN_FOOT = 180 + 100 * Math.tan((LEAN_DEGREES * Math.PI) / 180);

/** A shelf of untitled books, the last one leaning on the rest. */
const Bookshelf = () => (
    <svg
        viewBox="0 0 243 182"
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
        <g transform={`rotate(-${LEAN_DEGREES} ${LEAN_FOOT} ${SHELF})`}>
            <rect x={LEAN_FOOT} y={SHELF - 108} width="22" height="108" />
            <path d={`M${LEAN_FOOT} ${SHELF - 96}h22M${LEAN_FOOT} ${SHELF - 12}h22`} />
        </g>
        <path d={`M0 ${SHELF}H243M0 ${SHELF + 6}H243`} />
    </svg>
);
