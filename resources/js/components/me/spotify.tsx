import { Cell, Grid } from '@/components/grid';
import { SlashLink } from '@/components/me/hobby-parts';
import { linkClassName, linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { TopItems } from '@/types';

// The link's half-row, a full cell's height for each of the five tracks, and the artists' half-row.
const ROWS = [0.5, 1, 1, 1, 1, 1, 0.5];

export const SPOTIFY_ROWS = 6;

// The art fills its cell's first square. Its frame lies over the cell's strokes, with its right side on the next
// gridline, so the accent on hover traces the whole art, raised over the neighbouring rows' art.
const artClassName =
    'relative -my-(--stroke) -ml-(--stroke) box-content aspect-square h-full shrink-0 border-(length:--stroke) border-border transition-colors group-hover:z-10 group-hover:border-primary group-focus-visible:z-10 group-focus-visible:border-primary';

/**
 * Joel's top tracks, a row of cells each, with his top artists underneath. `spotify` is deferred, and null
 * without Spotify's keys: a turntable holds the same cells until it loads, and in its place when it doesn't.
 */
export const Spotify = ({ spotify }: { spotify?: TopItems | null }) =>
    spotify ? <TopTracks spotify={spotify} /> : <Turntable />;

const TopTracks = ({ spotify }: { spotify: TopItems }) => (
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
                            className="group flex h-full items-center gap-3 pr-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                            {track.art ? (
                                <img
                                    src={track.art}
                                    alt=""
                                    width={121}
                                    height={121}
                                    loading="lazy"
                                    className={`${artClassName} object-cover`}
                                />
                            ) : (
                                <span aria-hidden className={`${artClassName} bg-muted`} />
                            )}
                            <span className="min-w-0 flex-1">
                                <span
                                    aria-hidden
                                    className="block font-mono text-caption text-muted-foreground tabular-nums"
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

/** Spotify's cells without its feed: a turntable seen from above, at rest. */
const Turntable = () => (
    <Grid cols={3} rows={[0.5, SPOTIFY_ROWS - 0.5]}>
        <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex items-center px-3">
            <p className="font-title text-xl font-bold">music</p>
        </Cell>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <svg
                viewBox="0 0 60 110"
                className="size-full"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.3"
                aria-hidden="true"
            >
                <circle cx="27" cy="36" r="24" />
                <circle cx="27" cy="36" r="25.5" strokeDasharray="0.5 1.1" />
                <circle cx="27" cy="36" r="22.5" className="fill-muted" />
                {[20.5, 18.5, 16.5, 14, 12].map((r) => (
                    <circle key={r} cx="27" cy="36" r={r} strokeWidth="0.15" />
                ))}
                <circle cx="27" cy="36" r="7" className="fill-primary" />
                <circle cx="27" cy="36" r="0.9" className="fill-background" />
                <rect x="49.5" y="6" width="5" height="6" rx="0.6" />
                <circle cx="52" cy="17" r="3.5" />
                <circle cx="52" cy="17" r="1" />
                <path d="M52 17V52L44.5 58" />
                <path d="M44.5 58l-2.8 1.2 1.4 3.2 2.8-1.2z" />
                <path d="M55 46h2.5v4H55" />
                <rect x="6" y="72" width="13" height="8" rx="0.8" />
                {['33', '45'].map((speed, index) => (
                    <g key={speed}>
                        <rect x={6 + index * 8} y="86" width="6" height="4.5" rx="0.6" />
                        <text
                            x={9 + index * 8}
                            y="95.5"
                            fill="currentColor"
                            stroke="none"
                            fontSize="2.6"
                            textAnchor="middle"
                            className="font-mono"
                        >
                            {speed}
                        </text>
                    </g>
                ))}
                <rect x="48.5" y="68" width="3" height="32" rx="1.5" />
                {[72, 78, 84, 90, 96].map((y) => (
                    <path key={y} d={`M54 ${y}h2`} />
                ))}
                <rect x="47" y="82.5" width="6" height="3" rx="0.6" className="fill-primary" />
            </svg>
        </Cell>
    </Grid>
);
