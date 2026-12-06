import '../css/app.css';

import { ThemeProvider } from '@/hooks/use-theme';
import { installJobMorph } from '@/lib/job-morph';
import { createInertiaApp, router } from '@inertiajs/react';

const appName = import.meta.env.VITE_APP_NAME || 'joel christensen';

if (typeof window !== 'undefined') installJobMorph();

void createInertiaApp({
    serverHead: true,
    title: (title) => (title ? `${title} | ${appName}` : appName),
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
