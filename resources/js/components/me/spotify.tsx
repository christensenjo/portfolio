import { Cell, Grid } from '@/components/grid';
import { SlashLink } from '@/components/me/hobby-parts';
import { POSTER_HEIGHT } from '@/components/me/letterboxd';
import { linkClassName, linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { TopItems } from '@/types';

// The link's half-row, a full cell's height for each of the five tracks, and the artists' half-row.
const ROWS = [0.5, 1, 1, 1, 1, 1, 0.5];

export const SPOTIFY_ROWS = 6;

// Framed like a Letterboxd poster, and as tall, so the two groups' pictures line up in size.
const artSize = { width: POSTER_HEIGHT, height: POSTER_HEIGHT };
const artClassName =
    'box-content shrink-0 border-(length:--stroke) border-border transition-colors group-hover:border-primary group-focus-visible:border-primary';

/** Joel's top tracks, a row of cells each, with his top artists underneath. */
export const Spotify = ({ spotify }: { spotify: TopItems }) => (
    <Grid cols={3} rows={ROWS}>
        <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex items-center justify-end px-3">
            <SlashLink href={spotify.profile} name="spotify" />
        </Cell>
        {/* The list only groups the tracks: each one lands on the grid itself. */}
        <ol className="contents">
            {spotify.tracks.map((track, index) => (
                <li key={track.id} className="contents">
                    <Cell col={1} row={index + 2} colSpan={3} stroke="t r b l" surface>
                        <a
                            href={track.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex h-full items-center gap-3 px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                            {track.art ? (
                                <img
                                    src={track.art}
                                    alt=""
                                    width={121}
                                    height={121}
                                    loading="lazy"
                                    style={artSize}
                                    className={`${artClassName} object-cover`}
                                />
                            ) : (
                                <span aria-hidden style={artSize} className={`${artClassName} bg-muted`} />
                            )}
                            <span className="min-w-0 flex-1">
                                <span
                                    aria-hidden
                                    className="block font-mono text-xs text-muted-foreground tabular-nums"
                                >
                                    {index + 1}
                                </span>
                                <span
                                    className={cn(
                                        linkTitleClassName,
                                        'mt-1 line-clamp-2 text-lg leading-tight font-bold',
                                    )}
                                >
                                    {track.name}
                                </span>
                                <span className="mt-1 block truncate text-sm text-muted-foreground">
                                    {track.artists.join(', ')}
                                </span>
                            </span>
                        </a>
                    </Cell>
                </li>
            ))}
        </ol>
        <Cell col={1} row={7} colSpan={3} stroke="t r b l" surface className="flex items-center px-3">
            <p className="truncate text-sm">
                {spotify.artists.map((artist, index) => (
                    <span key={artist.url}>
                        {index > 0 && (
                            <span aria-hidden className="text-muted-foreground">
                                {' '}
                                ·{' '}
                            </span>
                        )}
                        <a href={artist.url} target="_blank" rel="noopener noreferrer" className={linkClassName}>
                            {artist.name}
                        </a>
                    </span>
                ))}
            </p>
        </Cell>
    </Grid>
);

