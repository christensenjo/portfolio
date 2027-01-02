import { Link } from '@inertiajs/react';
import type { MouseEvent } from 'react';

import { Cell, Grid } from '@/components/grid';
import { linkClassName, linkTitleClassName } from '@/components/ui/text-link';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useMediaQuery } from '@/hooks/use-media-query';
import { isPlainClick, openJob } from '@/lib/job-morph';
import type { Job, SideProject } from '@/types';

type WorkSectionProps = {
    workHistory: Job[];
    sideProjects: SideProject[];
    showcaseProject?: {
        name: string;
        company: string;
        href?: string;
    };
};

// A row's hint opens left of the grid when the margin fits it: the 3-cell column plus a 2-cell hint on each side is
// 861px, and the rest is gap and edge room. Narrower, it opens above the row.
const HINT_FITS_LEFT = '(min-width: 880px)';

// The hint clears the cell's 16px padding as well as the usual 8px gap.
const LEFT_HINT_OFFSET = 24;

const morphOnPlainClick = (event: MouseEvent, job: Job) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    openJob(job);
};

export const WorkSection = ({
    workHistory,
    sideProjects,
    showcaseProject = {
        name: '/primestats.net',
        company: "dunc'd on",
    },
}: WorkSectionProps) => {
    const hintLeft = useMediaQuery(HINT_FITS_LEFT);

    return (
        <Grid cols={3} rows={[0.5, 0.5, 2.5, 0.5, 1, 1, 1]}>
            <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex flex-col justify-center px-3">
                <h2 className="font-title text-xl font-bold text-balance">{'{ work }'}</h2>
            </Cell>

            <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface className="relative">
                <span className="font-title absolute top-2 right-3 text-base font-bold">showcase</span>
                <div className="flex h-full flex-col items-center justify-center gap-4">
                    <p className="text-center text-sm">
                        <span>{showcaseProject.name} for </span>
                        <span className="font-title font-bold">{showcaseProject.company}</span>
                    </p>
                    <a
                        href="https://primestats.net"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block h-fit w-[calc(100%-2rem)] cursor-pointer bg-muted shadow-lg hover:shadow-xl"
                    >
                        <img
                            src="/images/primestats.webp"
                            alt="PrimeStats basketball analytics dashboard showing player statistics"
                            width={688}
                            height={440}
                            loading="lazy"
                            className="rounded-lg transition-transform duration-200 ease-in-out group-hover:scale-105"
                        />
                    </a>
                </div>
            </Cell>

            <Cell col={1} row={5} stroke="t l" surface />
            <Cell col={2} row={5} stroke="t r" surface />
            <Cell col={1} row={6} stroke="b l" surface />
            <Cell col={2} row={6} stroke="r" surface />
            <Cell col={2} row={7} stroke="b l" surface />
            <Cell col={3} row={7} stroke="t r b" surface />

            <Cell col={1} row={5} colSpan={2} rowSpan={2} className="p-4">
                <p className="mb-3 text-base">work history</p>
                <ul className="space-y-1.5">
                    {workHistory.map((job) => (
                        <li key={job.slug}>
                            <Tooltip delay={300}>
                                <TooltipTrigger
                                    render={
                                        <Link
                                            href={`/work/${job.slug}`}
                                            onClick={(event) => morphOnPlainClick(event, job)}
                                        />
                                    }
                                    data-job-part="frame"
                                    data-job-slug={job.slug}
                                    className="group relative z-10 flex items-baseline justify-between gap-2 text-base after:absolute after:-inset-x-1 after:-inset-y-[3px] after:content-['']"
                                >
                                    <span
                                        data-job-part="name"
                                        data-job-slug={job.slug}
                                        className={cn(linkTitleClassName, 'inline-block font-bold')}
                                    >
                                        {job.name}
                                    </span>
                                    <span
                                        data-job-part="role"
                                        data-job-slug={job.slug}
                                        className="inline-block text-sm"
                                    >
                                        {job.role}
                                    </span>
                                </TooltipTrigger>
                                <TooltipContent
                                    side={hintLeft ? 'left' : 'top'}
                                    sideOffset={hintLeft ? LEFT_HINT_OFFSET : undefined}
                                    align="start"
                                    className="max-w-[calc(var(--cell)*2-16px)] text-pretty"
                                >
                                    {job.summary}
                                </TooltipContent>
                            </Tooltip>
                        </li>
                    ))}
                </ul>
            </Cell>

            <Cell
                col={2}
                row={6}
                colSpan={2}
                rowSpan={2}
                className="relative top-(--cell-half) flex flex-col justify-center p-3 text-right"
            >
                <p className="mb-3 text-base">side projects, etc</p>
                <div className="grid grid-cols-2 grid-rows-2 gap-2" style={{ justifyItems: 'end' }}>
                    {sideProjects.slice(0, 4).map((project) => (
                        // No ↗ here: two names side by side already fill the cell.
                        <a
                            key={project.name}
                            href={project.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(linkClassName, 'w-fit max-w-26 text-base whitespace-nowrap')}
                        >
                            /<span className="font-bold">{project.name}</span>
                        </a>
                    ))}
                </div>
            </Cell>
        </Grid>
    );
};
