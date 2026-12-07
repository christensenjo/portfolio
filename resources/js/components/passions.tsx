import { useEffect } from 'react';
import { flushSync } from 'react-dom';

import { Cell } from '@/components/grid';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { SideProject } from '@/types';

type Passion = {
    id: string;
    label: string;
    hint: string;
    body: string;
    /** Names of side projects (from the work section) that the detail links to. */
    projects?: string[];
    photos?: { src: string; alt: string }[];
};

const PASSIONS = [
    {
        id: 'family',
        label: 'my family',
        hint: 'PLACEHOLDER: hint',
        body: 'PLACEHOLDER: a sentence or two about my family',
        photos: [],
    },
    {
        id: 'basketball',
        label: 'basketball',
        hint: 'PLACEHOLDER: hint',
        body: 'PLACEHOLDER: a sentence or two about basketball',
        projects: ['nba shot viz', 'la clippers'],
    },
    {
        id: 'running',
        label: 'running',
        hint: 'PLACEHOLDER: hint',
        body: 'PLACEHOLDER: a sentence or two about running',
    },
    {
        id: 'games',
        label: 'fantasy games and books',
        hint: 'PLACEHOLDER: hint',
        body: 'PLACEHOLDER: a sentence or two about fantasy games and books',
    },
] as const satisfies Passion[];

export type PassionId = (typeof PASSIONS)[number]['id'];

const DETAIL_ID = 'passion-detail';

const findPassion = (id: PassionId): Passion => PASSIONS.find((passion) => passion.id === id)!;

/** The about grid's last row, in cell units: the open passion's detail (taller with photos), or a half-row so the section still ends on a gridline. */
export const aboutTrailingRows = (id: PassionId | null) => {
    if (id === null) return 0.5;
    return (findPassion(id).photos?.length ?? 0) > 0 ? 2.5 : 1.5;
};

let latestMorph: ViewTransition | null = null;

// The detail and footer are only named during this transition, so the theme switch's circular reveal stays whole.
const morph = (update: () => void) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduceMotion) {
        flushSync(update);
        return Promise.resolve();
    }

    const root = document.documentElement;
    root.dataset.morph = 'passions';
    const transition = document.startViewTransition(() => flushSync(update));
    latestMorph = transition;
    void transition.finished.finally(() => {
        if (latestMorph === transition) delete root.dataset.morph;
    });

    return transition.updateCallbackDone.catch(() => undefined);
};

type PassionsProps = {
    open: PassionId | null;
    onOpenChange: (open: PassionId | null) => void;
    sideProjects: SideProject[];
};

export const PassionList = ({ open, onOpenChange }: Omit<PassionsProps, 'sideProjects'>) => {
    const toggle = (id: PassionId) => {
        const next = open === id ? null : id;
        void morph(() => onOpenChange(next)).then(() => {
            const target = next === null ? `[data-passion="${id}"]` : `#${DETAIL_ID}-close`;
            document.querySelector<HTMLElement>(target)?.focus();
        });
    };

    return (
        <ul className="mt-2 space-y-1">
            {PASSIONS.map((passion) => {
                const expanded = open === passion.id;

                return (
                    <li key={passion.id}>
                        <Tooltip>
                            <TooltipTrigger
                                aria-expanded={expanded}
                                aria-controls={open === null ? undefined : DETAIL_ID}
                                data-passion={passion.id}
                                onClick={() => toggle(passion.id)}
                                className="inline-flex items-baseline gap-1.5 text-right"
                            >
                                <span
                                    className={cn(
                                        'underline decoration-foreground/45 decoration-dotted underline-offset-4',
                                        expanded && 'font-bold text-primary no-underline',
                                    )}
                                >
                                    {passion.label}
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'hidden w-3 text-center text-sm text-primary motion-safe:transition-transform [@media(hover:none)]:inline-block',
                                        expanded && 'rotate-45',
                                    )}
                                >
                                    +
                                </span>
                            </TooltipTrigger>
                            <TooltipContent side="left">{passion.hint}</TooltipContent>
                        </Tooltip>
                    </li>
                );
            })}
        </ul>
    );
};

type PassionDetailProps = PassionsProps & { row: number };

/** The cell under the passions box. Together they draw one L-shaped outline, so the box above drops its bottom stroke. */
export const PassionDetail = ({ open, onOpenChange, sideProjects, row }: PassionDetailProps) => {
    const close = () => {
        const trigger = document.querySelector<HTMLElement>(`[data-passion="${open}"]`);
        void morph(() => onOpenChange(null)).then(() => trigger?.focus());
    };

    useEffect(() => {
        if (open === null) return;

        const closeOnEscape = (event: KeyboardEvent) => {
            // Only from the passions themselves, so Escape in another popup (like the <? menu) leaves the detail open.
            const fromPassions =
                event.target instanceof Element && event.target.closest('[data-passion], .passion-detail');
            if (event.key === 'Escape' && !event.defaultPrevented && fromPassions) close();
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => document.removeEventListener('keydown', closeOnEscape);
    });

    if (open === null) return null;

    const passion = findPassion(open);
    const projects = sideProjects.filter((project) => passion.projects?.includes(project.name));
    const photos = passion.photos ?? [];

    return (
        <Cell
            col={1}
            row={row}
            colSpan={3}
            stroke="r b l"
            surface
            className="passion-detail relative flex flex-col px-4 py-3"
        >
            {/* The top stroke over column 1 only; columns 2-3 open into the passions box. */}
            <span
                aria-hidden="true"
                className="absolute top-0 -left-(--stroke) h-(--stroke) w-[calc(var(--cell)+var(--stroke))] bg-border"
            />
            <section id={DETAIL_ID} aria-labelledby={`${DETAIL_ID}-title`} className="flex h-full flex-col gap-2">
                <div className="flex items-baseline justify-between">
                    <h3 id={`${DETAIL_ID}-title`} className="font-title text-xl font-bold">
                        {passion.label}
                    </h3>
                    <button
                        id={`${DETAIL_ID}-close`}
                        type="button"
                        aria-label={`Close ${passion.label}`}
                        onClick={close}
                        className="cursor-pointer px-1 text-base transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
                    >
                        ×
                    </button>
                </div>
                <p className="text-sm">{passion.body}</p>
                {projects.length > 0 && (
                    <div className="mt-1.5 flex gap-4 text-sm">
                        {projects.map((project) => (
                            <a
                                key={project.name}
                                href={project.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="transition-colors hover:text-primary"
                            >
                                /<span className="font-bold">{project.name}</span>
                            </a>
                        ))}
                    </div>
                )}
                {photos.length > 0 && (
                    <div className="mt-1 grid grid-cols-3 gap-2">
                        {photos.map((photo) => (
                            <img
                                key={photo.src}
                                src={photo.src}
                                alt={photo.alt}
                                loading="lazy"
                                className="aspect-square w-full border-(length:--stroke) border-border object-cover"
                            />
                        ))}
                    </div>
                )}
            </section>
        </Cell>
    );
};
