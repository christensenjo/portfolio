import '../css/app.css';

import { NowPlaying } from '@/components/now-playing';
import { ThemeProvider } from '@/hooks/use-theme';
import { installJobMorph } from '@/lib/job-morph';
import { createInertiaApp, router } from '@inertiajs/react';

if (typeof window !== 'undefined') {
    installJobMorph();

    // Instant visits replace history on response, so serverHead receives no navigate event.
    router.on('success', ({ detail: { page } }) => {
        const head = page.props.head as string[] | undefined;
        const title = head?.find((tag) => tag.startsWith('<title '));
        if (title) document.title = new DOMParser().parseFromString(title, 'text/html').title;
    });
}

void createInertiaApp({
    // The server head is the only source of titles: it has already applied the title template.
    serverHead: true,
    // Mounted outside the page so it stays put, and keeps polling, across Inertia visits.
    withApp: (app) => (
        <ThemeProvider>
            {app}
            <NowPlaying />
        </ThemeProvider>
    ),
    progress: {
        color: '#4B5563',
    },
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
