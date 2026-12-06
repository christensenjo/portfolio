import { Cell, Grid } from '@/components/grid';
import type { Review, TopItems } from '@/types';

const LETTERBOXD_PROFILE = 'https://letterboxd.com/joelbc/';

const TOP_FOUR = [
    { title: 'The Dark Knight', href: 'https://letterboxd.com/film/the-dark-knight/', poster: 'the-dark-knight' },
    { title: 'The Lighthouse', href: 'https://letterboxd.com/film/the-lighthouse-2019/', poster: 'the-lighthouse' },
    { title: 'Casino Royale', href: 'https://letterboxd.com/film/casino-royale-2006/', poster: 'casino-royale' },
    {
        title: 'The Return of the King',
        href: 'https://letterboxd.com/film/the-lord-of-the-rings-the-return-of-the-king/',
        poster: 'the-return-of-the-king',
    },
];

const stars = (rating: number) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '');

type MediaSectionProps = {
    /** Deferred: undefined until it loads after the first render. */
    reviews?: Review[];
    /** Deferred like reviews; null when Spotify can't be read. */
    spotify?: TopItems | null;
};

export const MediaSection = ({ reviews, spotify }: MediaSectionProps) => (
    <Grid cols={3} rows={[0.5, 0.5, 1.5, 0.5, 3, 0.5, 2, 0.5]}>
        <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex flex-col justify-center px-3">
            <h2 className="font-title text-xl font-bold text-balance">{'{ PLACEHOLDER: media }'}</h2>
        </Cell>

        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface className="flex flex-col justify-between p-3">
            <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm">PLACEHOLDER: top 4</h3>
                <a
                    href={LETTERBOXD_PROFILE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base transition-colors hover:text-primary"
                >
                    /<span className="font-bold">letterboxd</span>
                </a>
            </div>
            <ul className="grid grid-cols-4 gap-2">
                {TOP_FOUR.map((film) => (
                    <li key={film.poster}>
                        <a
                            href={film.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block border-(length:--stroke) border-border transition-colors hover:border-primary"
                        >
                            <img
                                src={`/images/letterboxd/${film.poster}.jpg`}
                                alt={film.title}
                                width={230}
                                height={345}
                                loading="lazy"
                                className="aspect-2/3 w-full object-cover"
                            />
                        </a>
                    </li>
                ))}
            </ul>
        </Cell>

        {reviews && reviews.length > 0 && (
            <Cell col={2} row={5} colSpan={2} stroke="t r b l" surface className="flex flex-col px-3 pt-2.5">
                <h3 className="text-sm">PLACEHOLDER: recent reviews</h3>
                <ul className="divide-y divide-dashed divide-gridline">
                    {reviews.map((review) => (
                        <li key={review.url} className="group relative py-2.5 leading-snug">
                            <div className="flex items-baseline justify-between gap-2">
                                <p className="truncate">
                                    <a
                                        href={review.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-bold transition-colors group-hover:text-primary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                                    >
                                        {review.title}
                                    </a>
                                    {review.year && (
                                        <span className="text-sm text-muted-foreground"> {review.year}</span>
                                    )}
                                </p>
                                {review.rating !== null && (
                                    <span
                                        className="shrink-0 text-sm text-primary"
                                        role="img"
                                        aria-label={`${review.rating} out of 5 stars`}
                                    >
                                        {stars(review.rating)}
                                    </span>
                                )}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-sm">{review.text}</p>
                            <time dateTime={review.published} className="text-xs text-muted-foreground">
                                {review.date}
                            </time>
                        </li>
                    ))}
                </ul>
            </Cell>
        )}

        {spotify && <SpotifyCell spotify={spotify} />}
    </Grid>
);

const SpotifyCell = ({ spotify }: { spotify: TopItems }) => (
    <Cell
        col={1}
        row={7}
        colSpan={3}
        stroke="t r b l"
        surface
        className="flex min-w-0 flex-col justify-between px-3 pt-2.5 pb-3"
    >
        <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-sm">PLACEHOLDER: on repeat</h3>
            <a
                href={spotify.profile}
                target="_blank"
                rel="noopener noreferrer"
                className="text-base transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
            >
                /<span className="font-bold">spotify</span>
            </a>
        </div>
        <ol className="flex min-w-0 flex-col gap-1.25">
            {spotify.tracks.map((track, index) => (
                <li key={track.id} className="min-w-0">
                    <a
                        href={track.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex min-w-0 items-center gap-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <span
                            aria-hidden
                            className="w-3.5 shrink-0 text-right text-xs text-muted-foreground tabular-nums"
                        >
                            {index + 1}
                        </span>
                        {track.art ? (
                            <img
                                src={track.art}
                                alt=""
                                width={22}
                                height={22}
                                loading="lazy"
                                className="size-5.5 shrink-0 border border-border object-cover"
                            />
                        ) : (
                            <span aria-hidden className="size-5.5 shrink-0 border border-border bg-muted" />
                        )}
                        <span className="min-w-0 truncate">
                            <span className="font-bold transition-colors group-hover:text-primary">{track.name}</span>{' '}
                            <span className="text-muted-foreground">— {track.artists.join(', ')}</span>
                        </span>
                    </a>
                </li>
            ))}
        </ol>
        <p className="truncate border-t border-dashed border-gridline pt-1.5 text-sm">
            PLACEHOLDER: artists{' '}
            {spotify.artists.map((artist, index) => (
                <span key={artist.url}>
                    {index > 0 && (
                        <span aria-hidden className="text-muted-foreground">
                            {' '}
                            ·{' '}
                        </span>
                    )}
                    <a
                        href={artist.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        {artist.name}
                    </a>
                </span>
            ))}
        </p>
    </Cell>
);
