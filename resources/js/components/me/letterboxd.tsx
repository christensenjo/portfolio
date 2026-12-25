import { Cell, Grid } from '@/components/grid';
import { SlashLink } from '@/components/me/hobby-parts';
import { linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { Review } from '@/types';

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

/**
 * A top-4 poster's height: a quarter of the 3-cell row, less the cell's padding (`p-3`), the 3 gaps (`gap-2`)
 * and the poster's own border, at 2:3. Spotify sizes its album art to match.
 */
export const POSTER_HEIGHT = 'calc((var(--cell) * 3 - var(--stroke) - 1.5rem - 1.5rem) / 4 * 1.5 - var(--stroke) * 3)';

const stars = (rating: number) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '');

/** Top 4 posters over the latest reviews. `reviews` is deferred: undefined until it loads after the first render. */
export const Letterboxd = ({ reviews }: { reviews?: Review[] }) => (
    <Grid cols={3} rows={[1.5, 0.5, 3]}>
        <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex flex-col justify-between p-3">
            <div className="flex justify-end">
                <SlashLink href={LETTERBOXD_PROFILE} name="letterboxd" />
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
            <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface className="flex flex-col px-3">
                <ul className="divide-y divide-dashed divide-gridline">
                    {reviews.map((review) => (
                        <li key={review.url} className="group relative py-2.5 leading-snug">
                            <div className="flex items-baseline justify-between gap-2">
                                <p className="truncate">
                                    <a
                                        href={review.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                            linkTitleClassName,
                                            'font-bold lowercase focus-visible:text-primary-text after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring',
                                        )}
                                    >
                                        {review.title}
                                    </a>
                                    {review.year && (
                                        <span className="text-sm text-muted-foreground"> {review.year}</span>
                                    )}
                                </p>
                                {review.rating !== null && (
                                    <span
                                        className="shrink-0 text-sm text-primary-text"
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
    </Grid>
);
