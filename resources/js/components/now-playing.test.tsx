import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import {
    fetchNowPlaying,
    footerClearance,
    NowPlayingTab,
    waveformBars,
    watchNowPlaying,
    type Track,
} from '@/components/now-playing';

const TRACK: Track = {
    id: '4uLU6hMCjMI75M1A2tKUQC',
    name: 'Never Gonna Give You Up',
    artists: ['Rick Astley', 'A Friend'],
    url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
};

const respondWith = (response: Response | Error) =>
    vi.stubGlobal(
        'fetch',
        vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response))),
    );

describe('fetchNowPlaying', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('returns the playing track', async () => {
        respondWith(Response.json(TRACK));

        await expect(fetchNowPlaying(new AbortController().signal)).resolves.toEqual(TRACK);
    });

    it('returns null when nothing is playing', async () => {
        respondWith(Response.json(null));

        await expect(fetchNowPlaying(new AbortController().signal)).resolves.toBeNull();
    });

    it('returns null when the endpoint fails', async () => {
        respondWith(new Response('', { status: 500 }));
        await expect(fetchNowPlaying(new AbortController().signal)).resolves.toBeNull();

        respondWith(new TypeError('Failed to fetch'));
        await expect(fetchNowPlaying(new AbortController().signal)).resolves.toBeNull();
    });
});

describe('watchNowPlaying', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
    const setVisibility = (state: DocumentVisibilityState) => {
        page.visibilityState = state;
        page.dispatchEvent(new Event('visibilitychange'));
    };
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(TRACK)));

    beforeEach(() => {
        vi.useFakeTimers();
        page.visibilityState = 'visible';
        fetchMock.mockClear();
        vi.stubGlobal('document', page);
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('reports the track at once and every 45 seconds while the page is visible', async () => {
        const onTrack = vi.fn();
        const stop = watchNowPlaying(onTrack);

        await vi.advanceTimersByTimeAsync(0);
        expect(onTrack).toHaveBeenLastCalledWith(TRACK);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(45_000);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        stop();
    });

    it('pauses while the page is hidden and refreshes when it comes back', async () => {
        const stop = watchNowPlaying(vi.fn());
        await vi.advanceTimersByTimeAsync(0);

        setVisibility('hidden');
        await vi.advanceTimersByTimeAsync(5 * 60_000);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        setVisibility('visible');
        await vi.advanceTimersByTimeAsync(0);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        stop();
    });

    it('does not refetch on a quick tab switch before the interval is up', async () => {
        const stop = watchNowPlaying(vi.fn());
        await vi.advanceTimersByTimeAsync(10_000);

        setVisibility('hidden');
        setVisibility('visible');
        await vi.advanceTimersByTimeAsync(34_000);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(1_000);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        stop();
    });

    it('reports null when nothing is playing', async () => {
        fetchMock.mockImplementationOnce(() => Promise.resolve(Response.json(null)));
        const onTrack = vi.fn();
        const stop = watchNowPlaying(onTrack);

        await vi.advanceTimersByTimeAsync(0);
        expect(onTrack).toHaveBeenLastCalledWith(null);
        stop();
    });

    it('stops polling once stopped', async () => {
        const stop = watchNowPlaying(vi.fn());
        await vi.advanceTimersByTimeAsync(0);
        stop();

        await vi.advanceTimersByTimeAsync(5 * 60_000);
        setVisibility('visible');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

describe('NowPlayingTab', () => {
    const markup = renderToStaticMarkup(<NowPlayingTab track={TRACK} />);

    it('links to the track in a new tab, named with the song and artists', () => {
        expect(markup).toContain(`href="${TRACK.url}"`);
        expect(markup).toContain('target="_blank"');
        expect(markup).toContain('aria-label="Now playing: Never Gonna Give You Up by Rick Astley, A Friend"');
    });

    it('hides the waveform from assistive tech and only animates it under motion-safe', () => {
        expect(markup).toMatch(/<span class="[^"]*" aria-hidden="true"><span class="[^"]*motion-safe:animate-wave/);
        expect(markup).not.toMatch(/[" ]animate-wave/);
    });
});

describe('footerClearance', () => {
    const footerAt = (top: number) => ({ getBoundingClientRect: () => ({ top }) as DOMRect });

    it('is zero while the footer is below the viewport or missing', () => {
        expect(footerClearance(footerAt(1200), 800)).toBe(0);
        expect(footerClearance(footerAt(800), 800)).toBe(0);
        expect(footerClearance(null, 800)).toBe(0);
    });

    it('is how far the footer has scrolled into view', () => {
        expect(footerClearance(footerAt(650), 800)).toBe(150);
    });
});

describe('waveformBars', () => {
    it('draws the same bars for the same track', () => {
        expect(waveformBars(TRACK.id)).toEqual(waveformBars(TRACK.id));
        expect(waveformBars(TRACK.id)).not.toEqual(waveformBars('another-track'));
        expect(waveformBars(TRACK.id)).toHaveLength(10);
    });
});
