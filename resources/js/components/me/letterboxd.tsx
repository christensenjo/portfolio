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

const stars = (rating: number) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '');

/**
 * The top 4 posters, with the latest reviews under them in the same cell. `reviews` is deferred: undefined until it
 * loads after the first render. The cell is as tall as three reviews need, so it ends half a row short of its place.
 */
export const Letterboxd = ({ reviews }: { reviews?: Review[] }) => (
    <Grid cols={3} rows={[0.5, 4]}>
        <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex items-center justify-end px-3">
            <SlashLink href={LETTERBOXD_PROFILE} name="letterboxd" />
        </Cell>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface className="flex flex-col px-3 pt-3">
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
            {reviews && reviews.length > 0 && (
                <ul className="mt-3 divide-y divide-dashed divide-gridline">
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
            )}
        </Cell>
    </Grid>
);
