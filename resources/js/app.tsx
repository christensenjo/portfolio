import '../css/app.css';

import { NowPlaying } from '@/components/now-playing';
import { ThemeProvider } from '@/hooks/use-theme';
import { installJobMorph } from '@/lib/job-morph';
import { createInertiaApp, router, type ResolvedComponent } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';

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
    resolve: (name) =>
        resolvePageComponent<ResolvedComponent>(
            [`./pages/${name}.tsx`, `./pages/${name}.jsx`],
            import.meta.glob<ResolvedComponent>(
                ['./pages/**/*.{tsx,jsx}', '!./pages/**/*.{test,spec}.{tsx,jsx}', '!./pages/**/__tests__/**'],
                { import: 'default' },
            ),
        ),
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
