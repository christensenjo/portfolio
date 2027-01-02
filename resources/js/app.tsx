import '../css/app.css';

import { NowPlaying } from '@/components/now-playing';
import { ThemeProvider } from '@/hooks/use-theme';
import { installJobMorph } from '@/lib/job-morph';
import { createInertiaApp, router, type ResolvedComponent } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { startTransition } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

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
    setup({ el, App, props }) {
        // NowPlaying is mounted outside the page so it stays put, and keeps polling, across Inertia visits.
        const app = (
            <ThemeProvider>
                <App {...props} />
                <NowPlaying />
            </ThemeProvider>
        );
        if (!el) return app;
        if (el.hasAttribute('data-server-rendered')) {
            hydrateRoot(el, app);
            return;
        }
        // In a transition React renders the first page in short slices and lets the browser handle input between
        // them, instead of holding the main thread until the whole page is built.
        const root = createRoot(el);
        startTransition(() => root.render(app));
    },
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
