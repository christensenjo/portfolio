import '../css/app.css';

import { ThemeProvider } from '@/hooks/use-theme';
import { installJobMorph } from '@/lib/job-morph';
import { createInertiaApp, router } from '@inertiajs/react';

if (typeof window !== 'undefined') installJobMorph();

void createInertiaApp({
    // The server head is the only source of titles: it has already applied the title template.
    serverHead: true,
    withApp: (app) => <ThemeProvider>{app}</ThemeProvider>,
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
