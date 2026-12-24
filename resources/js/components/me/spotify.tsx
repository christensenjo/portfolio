import { Cell, Grid } from '@/components/grid';
import type { TopItems } from '@/types';

/** Joel's top tracks, with his top artists underneath. */
export const Spotify = ({ spotify }: { spotify: TopItems }) => (
    <Grid cols={3} rows={2}>
        <Cell
            col={1}
            row={1}
            colSpan={3}
            rowSpan={2}
            stroke="t r b l"
            surface
            className="flex min-w-0 flex-col justify-between px-3 pt-2.5 pb-3"
        >
            <div className="flex justify-end">
                <a
                    href={spotify.profile}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base transition-colors outline-none hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring"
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
                                <span className="font-bold transition-colors group-hover:text-primary-text">
                                    {track.name}
                                </span>{' '}
                                <span className="text-muted-foreground">— {track.artists.join(', ')}</span>
                            </span>
                        </a>
                    </li>
                ))}
            </ol>
            <p className="truncate border-t border-dashed border-gridline pt-1.5 text-sm">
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
                            className="transition-colors outline-none hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            {artist.name}
                        </a>
                    </span>
                ))}
            </p>
        </Cell>
    </Grid>
);
