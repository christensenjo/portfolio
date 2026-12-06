import { Link } from '@inertiajs/react';

import type { Job } from '@/types';

// A plain stand-in until the job-detail design lands; the morph from the homepage replaces it.
export default function Show({ job }: { job: Job }) {
    return (
        <main className="mx-auto min-h-dvh max-w-2xl bg-background px-4 py-16 text-foreground">
            <Link href="/" className="text-sm transition-colors hover:text-primary">
                ← back
            </Link>

            <header className="mt-8 mb-6">
                <h1 className="font-title text-3xl font-bold">{job.name}</h1>
                <p className="mt-1 text-sm">
                    {job.role} ·{' '}
                    <a
                        href={job.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors hover:text-primary"
                    >
                        {job.href.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </a>
                </p>
            </header>

            <article
                className="space-y-4 [&_a]:underline [&_a:hover]:text-primary"
                dangerouslySetInnerHTML={{ __html: job.body }}
            />
        </main>
    );
}
