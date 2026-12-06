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

            {job.letter && (
                <a
                    href="mailto:joelchristensen.dev@gmail.com"
                    className="mt-8 inline-flex items-center gap-2 text-sm transition-colors hover:text-primary"
                >
                    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="currentColor">
                        <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
                    </svg>
                    contact me for references
                </a>
            )}
        </main>
    );
}
