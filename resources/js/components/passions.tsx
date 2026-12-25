import { Link } from '@inertiajs/react';

import { onPlainClick, openMe } from '@/lib/job-morph';

/** Each passion has a cell on /me, at `#{id}`; "my family" is the photos. */
export const PASSIONS = [
    { id: 'family', label: 'my family' },
    { id: 'basketball', label: 'basketball' },
    { id: 'running', label: 'running' },
    { id: 'fantasy', label: 'fantasy games and books' },
] as const;

export type PassionId = (typeof PASSIONS)[number]['id'];

/** The homepage list: each passion links to its cell on /me and morphs into it. */
export const PassionList = () => (
    <ul className="mt-2 space-y-1">
        {PASSIONS.map((passion) => (
            <li key={passion.id}>
                <Link
                    href={`/me#${passion.id}`}
                    data-page-part={`passion-${passion.id}`}
                    onClick={onPlainClick(() => openMe(passion.id))}
                    className="inline-block decoration-foreground/60 decoration-dashed underline-offset-4 hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
                >
                    {passion.label}
                </Link>
            </li>
        ))}
    </ul>
);
