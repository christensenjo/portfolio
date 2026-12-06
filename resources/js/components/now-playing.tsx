import { useEffect, useState } from 'react';

import { Cell, type Placement } from '@/components/grid';

export type Track = {
    id: string;
    name: string;
    artists: string[];
    url: string;
};

const POLL_INTERVAL_MS = 45_000;

export const fetchNowPlaying = async (signal: AbortSignal): Promise<Track | null> => {
    try {
        const response = await fetch('/api/spotify/now-playing', {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal,
        });

        return response.ok ? ((await response.json()) as Track | null) : null;
    } catch {
        return null;
    }
};

/** Reports the playing track now and every 45s while the page is visible, pausing while it's hidden. Returns a stop function. */
export const watchNowPlaying = (onTrack: (track: Track | null) => void) => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight = false;
    let lastFetchedAt = -Infinity;

    const schedule = (delay: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => void poll(), delay);
    };

    const poll = async () => {
        inFlight = true;
        const track = await fetchNowPlaying(controller.signal);
        inFlight = false;
        if (controller.signal.aborted) return;

        lastFetchedAt = Date.now();
        onTrack(track);
        if (document.visibilityState === 'visible') schedule(POLL_INTERVAL_MS);
    };

    // Coming back to the page waits out the current interval, so switching tabs can't outpace the poll.
    const resume = () => {
        if (inFlight || document.visibilityState !== 'visible') return;
        schedule(Math.max(0, lastFetchedAt + POLL_INTERVAL_MS - Date.now()));
    };

    const onVisibilityChange = () => (document.visibilityState === 'visible' ? resume() : clearTimeout(timer));

    resume();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
        controller.abort();
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', onVisibilityChange);
    };
};

const useNowPlaying = () => {
    const [track, setTrack] = useState<Track | null>(null);

    useEffect(() => watchNowPlaying(setTrack), []);

    return track;
};

// Seeded from the track id, so a track always draws the same bars.
export const waveformBars = (id: string) => {
    let seed = Array.from(id, (char) => char.charCodeAt(0)).reduce((hash, code) => (hash * 33 + code) >>> 0, 5381);
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

    return Array.from({ length: 10 }, () => ({
        height: 4 + Math.round(random() * 12),
        delay: -random() * 1.2,
    }));
};

const Waveform = ({ id }: { id: string }) => (
    <span className="flex h-4 shrink-0 items-center gap-0.5" aria-hidden="true">
        {waveformBars(id).map((bar, index) => (
            <span
                key={index}
                className="w-0.5 rounded-full bg-primary motion-safe:animate-wave"
                style={{ height: bar.height, animationDelay: `${bar.delay.toFixed(2)}s` }}
            />
        ))}
    </span>
);

/** A tab on top of the hero card while something plays on Spotify. Its row is reserved either way, so it never shifts the page. */
export const NowPlaying = (placement: Placement) => {
    const track = useNowPlaying();

    return track && <NowPlayingTab track={track} {...placement} />;
};

export const NowPlayingTab = ({ track, ...placement }: Placement & { track: Track }) => {
    const artists = track.artists.join(', ');

    return (
        <Cell {...placement} stroke="t r l" surface className="flex min-w-0">
            <a
                href={track.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Now playing: ${track.name} by ${artists}`}
                className="flex w-full min-w-0 items-center justify-end gap-2 px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
            >
                <Waveform id={track.id} />
                <span className="flex min-w-0 flex-col text-right">
                    <span className="truncate">
                        <span className="text-primary">▶</span> <span className="font-bold">{track.name}</span>
                    </span>
                    <span className="truncate text-muted-foreground">{artists}</span>
                </span>
            </a>
        </Cell>
    );
};
