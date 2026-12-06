import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { fetchNowPlaying, NowPlayingTab, waveformBars, type Track } from '@/components/now-playing';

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

describe('NowPlayingTab', () => {
    const markup = renderToStaticMarkup(<NowPlayingTab track={TRACK} col={2} row={4} colSpan={2} />);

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

describe('waveformBars', () => {
    it('draws the same bars for the same track', () => {
        expect(waveformBars(TRACK.id)).toEqual(waveformBars(TRACK.id));
        expect(waveformBars(TRACK.id)).not.toEqual(waveformBars('another-track'));
        expect(waveformBars(TRACK.id)).toHaveLength(10);
    });
});
