import type { MouseEvent } from 'react';

import { BackCell } from '@/components/back-cell';
import { FooterSection } from '@/components/footer-section';
import { Cell, Grid, Gridlines } from '@/components/grid';
import { Seo } from '@/components/seo';
import { Badge } from '@/components/ui/badge';
import { useSnappedRows } from '@/hooks/use-snapped-rows';
import { closeJob, isPlainClick } from '@/lib/job-morph';
import { SOCIAL_LINKS } from '@/lib/social-links';
import type { Job } from '@/types';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const Month = ({ value }: { value: string }) => {
    const [year, month] = value.split('-');
    return <time dateTime={value}>{`${MONTHS[Number(month) - 1]} ${year}`}</time>;
};

const host = (href: string) => new URL(href).host.replace(/^www\./, '');

// The page grid opens with a half-row, so gridlines sit at n + 0.5 cells. A gap is half a cell or a whole one,
// whichever puts the next block back on a gridline.
const gapAfter = (position: number) => {
    const toGridline = (((0.5 - position) % 1) + 1) % 1;
    return toGridline < 0.5 ? toGridline + 1 : toGridline;
};

const CONTENT_START = 2.5;

const sum = (sizes: number[]) => sizes.reduce((total, size) => total + size, 0);

const ExternalIcon = () => (
    <svg
        viewBox="0 0 10 10"
        className="size-2.5 text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
    >
        <path d="M2 8 8 2M3.5 2H8v4.5" />
    </svg>
);

export default function Show({ job }: { job: Job }) {
    // Body and stack strip are measured; these estimates are the first render, on the server and the client alike.
    const [[bodyRows, stackRows], measureRef] = useSnappedRows([2, 0.5]);

    const back = (event: MouseEvent) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        closeJob(job.slug);
    };

    const rows = [bodyRows];
    rows.push(gapAfter(CONTENT_START + bodyRows));
    const stackRow = rows.length + 1;
    rows.push(stackRows);
    let letterRow: number | null = null;
    if (job.letter) {
        rows.push(gapAfter(CONTENT_START + sum(rows)));
        letterRow = rows.length + 1;
        rows.push(0.5);
    }
    const contentRows = sum(rows);

    return (
        <>
            <Seo description={job.summary} type="article" />
            <div className="relative min-h-dvh text-foreground">
                <div className="absolute inset-0 -z-20 bg-background" />
                <Gridlines rows={Math.ceil(CONTENT_START + contentRows + 1.5)} extendedRows={[2, 3]} />

                <main className="relative z-10">
                    <div className="centered-column">
                        <Grid cols={3} rows={[0.5, 1, 1, contentRows]}>
                            <BackCell data-job-part="nav" col={1} row={1} href="/#work" label="Back" onClick={back} />

                            <Cell
                                data-job-part="frame"
                                col={1}
                                row={3}
                                colSpan={3}
                                stroke="t r b l"
                                surface
                                className="flex flex-col justify-between py-2.5 pr-3 pl-3.5"
                            >
                                <h1 tabIndex={-1} className="outline-none">
                                    <span className="block text-base leading-6">
                                        <span data-job-part="role" className="inline-block">
                                            {job.role} <span className="text-muted-foreground">@</span>
                                        </span>{' '}
                                    </span>
                                    <span
                                        data-job-part="name"
                                        className="inline-block pr-1 font-title text-[30px] leading-[34px] font-bold"
                                    >
                                        {job.name}
                                    </span>
                                </h1>
                                <div className="flex items-baseline justify-between text-sm">
                                    <span className="tabular-nums">
                                        <Month value={job.start} /> – {job.end ? <Month value={job.end} /> : 'now'}
                                    </span>
                                    <a
                                        href={job.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-baseline gap-1 transition-colors hover:text-primary-text"
                                    >
                                        {host(job.href)}
                                        <ExternalIcon />
                                    </a>
                                </div>
                            </Cell>

                            <Grid data-job-part="content" col={1} row={4} colSpan={3} cols={3} rows={rows}>
                                <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface>
                                    <div
                                        ref={measureRef(0)}
                                        className="job-body px-4 py-3.5"
                                        dangerouslySetInnerHTML={{ __html: job.body }}
                                    />
                                </Cell>

                                <Cell
                                    col={1}
                                    row={stackRow}
                                    colSpan={3}
                                    stroke="t r b l"
                                    surface
                                    className="flex flex-col justify-center"
                                >
                                    <ul
                                        ref={measureRef(1)}
                                        aria-label="Stack"
                                        className="flex flex-wrap content-center gap-x-1.5 gap-y-1 py-1.5 pr-3 pl-3.5"
                                    >
                                        {job.stack.map((tech) => (
                                            <li key={tech}>
                                                <Badge>{tech}</Badge>
                                            </li>
                                        ))}
                                    </ul>
                                </Cell>

                                {letterRow !== null && (
                                    <Cell
                                        col={1}
                                        row={letterRow}
                                        colSpan={2}
                                        stroke="t r b l"
                                        surface
                                        className="flex items-center px-3.5"
                                    >
                                        <p className="flex items-center gap-2 text-base">
                                            <span
                                                aria-hidden="true"
                                                className="w-4.5 translate-y-1 text-center text-2xl leading-none font-bold text-primary"
                                            >
                                                *
                                            </span>
                                            ask me for references
                                        </p>
                                    </Cell>
                                )}
                            </Grid>
                        </Grid>
                    </div>

                    <FooterSection socialLinks={SOCIAL_LINKS} />
                </main>
            </div>
        </>
    );
}
