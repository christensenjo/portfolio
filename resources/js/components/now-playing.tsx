import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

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

/** How far the page footer reaches up into the viewport, so the floating tab can sit above it. */
export const footerClearance = (footer: Pick<Element, 'getBoundingClientRect'> | null, viewportHeight: number) =>
    footer ? Math.max(0, viewportHeight - footer.getBoundingClientRect().top) : 0;

// Rides up with the footer at the end of the page instead of covering its links. Re-measures when the page
// scrolls, resizes, changes height (a passion opening) or changes to another page without scrolling.
const useFooterClearance = () => {
    const [clearance, setClearance] = useState(0);

    useEffect(() => {
        let frame = 0;
        const measure = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() =>
                setClearance(footerClearance(document.querySelector('footer'), window.innerHeight)),
            );
        };

        const pageSize = new ResizeObserver(measure);
        pageSize.observe(document.body);
        const stopListeningForVisits = router.on('navigate', measure);
        window.addEventListener('scroll', measure, { passive: true });
        window.addEventListener('resize', measure);

        return () => {
            cancelAnimationFrame(frame);
            pageSize.disconnect();
            stopListeningForVisits();
            window.removeEventListener('scroll', measure);
            window.removeEventListener('resize', measure);
        };
    }, []);

    return clearance;
};

/** Floats in the bottom-right corner of every page while something plays on Spotify; renders nothing otherwise. */
export const NowPlaying = () => {
    const track = useNowPlaying();

    return track && <FloatingNowPlaying track={track} />;
};

const FloatingNowPlaying = ({ track }: { track: Track }) => {
    const clearance = useFooterClearance();

    return <NowPlayingTab track={track} lift={clearance} />;
};

export const NowPlayingTab = ({ track, lift = 0 }: { track: Track; lift?: number }) => {
    const artists = track.artists.join(', ');

    return (
        <a
            href={track.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Now playing: ${track.name} by ${artists}`}
            style={{ translate: `0 ${-lift}px` }}
            className="fixed right-4 bottom-4 z-40 flex max-w-[min(18rem,calc(100vw-2rem))] min-w-0 items-center gap-2 border-(length:--stroke) border-border bg-background px-3 py-2 text-sm [view-transition-name:now-playing] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
            <Waveform id={track.id} />
            <span className="flex min-w-0 flex-col">
                <span className="truncate">
                    <span className="text-primary">▶</span> <span className="font-bold">{track.name}</span>
                </span>
                <span className="truncate text-muted-foreground">{artists}</span>
            </span>
        </a>
    );
};
