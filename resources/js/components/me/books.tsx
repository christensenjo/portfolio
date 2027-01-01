import { Cell } from '@/components/grid';
import { Feed, Hobby, WithFavorites, type HobbyPlacement } from '@/components/me/hobby-parts';
import { RECENTLY_FINISHED } from '@/lib/recently-finished';

// `read` is a calendar day, so it's formatted in UTC, where its ISO date parses to.
const READ_ON = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const FAVORITE_BOOKS = [
    { title: 'The Fellowship of the Ring', author: 'J.R.R. Tolkien' },
    { title: 'Range', author: 'David Epstein' },
    { title: 'Dune', author: 'Frank Herbert' },
];

/**
 * What Joel finished lately, beside his favorites, or a bookshelf if that list is ever empty. The homepage's "fantasy
 * games and books" passion lands here.
 */
export const Books = ({ placement }: { placement: HobbyPlacement }) => (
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
                {RECENTLY_FINISHED.length > 0 ? (
                    <Feed label="recently finished">
                        <ul className="flex min-h-0 min-w-0 flex-col gap-1.5">
                            {RECENTLY_FINISHED.map(({ title, author, read, cover }) => (
                                <li key={title} className="flex min-w-0 items-center gap-2 text-xs leading-tight">
                                    <img
                                        src={cover}
                                        alt=""
                                        width={80}
                                        height={120}
                                        loading="lazy"
                                        className="aspect-2/3 w-5 shrink-0 border-(length:--stroke) border-border bg-muted object-cover"
                                    />
                                    <span className="min-w-0">
                                        <span className="block truncate font-bold">{title}</span>
                                        <span className="block truncate text-muted-foreground">
                                            {author} · <time dateTime={read}>{READ_ON.format(new Date(read))}</time>
                                        </span>
                                    </span>
                                </li>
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
