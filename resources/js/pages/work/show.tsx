import { Head, Link } from '@inertiajs/react';
import type { MouseEvent } from 'react';

import { FooterSection } from '@/components/footer-section';
import { Cell, Grid, Gridlines } from '@/components/grid';
import { PageNavigation } from '@/components/page-navigation';
import { Badge } from '@/components/ui/badge';
import { useSnappedRows } from '@/hooks/use-snapped-rows';
import { closeJob } from '@/lib/job-morph';
import { SITE_EMAIL, SOCIAL_LINKS } from '@/lib/site-links';
import type { Job } from '@/types';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** `2024-11` as `<time>nov 2024</time>`. */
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

const MailIcon = () => (
    <svg viewBox="0 0 24 24" className="size-4.5 shrink-0 text-primary" aria-hidden="true" fill="currentColor">
        <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
    </svg>
);

export default function Show({ job }: { job: Job }) {
    // Stack strip and body are measured; these estimates are the first render, on the server and the client alike.
    const [[stackRows, bodyRows], measureRef] = useSnappedRows([0.5, 2]);

    const back = (event: MouseEvent) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        closeJob(job.slug);
    };

    // Content rows, from the title cell's bottom edge: stack, gap, body, then the references cell after a gap.
    const rows = [stackRows];
    rows.push(gapAfter(CONTENT_START + stackRows));
    const bodyRow = rows.length + 1;
    rows.push(bodyRows);
    let letterRow: number | null = null;
    if (job.letter) {
        rows.push(gapAfter(CONTENT_START + rows.reduce((sum, size) => sum + size, 0)));
        letterRow = rows.length + 1;
        rows.push(0.5);
    }
    const contentRows = rows.reduce((sum, size) => sum + size, 0);

    return (
        <>
            <Head title={`${job.role} @ ${job.name}`} />
            <div className="relative min-h-dvh text-foreground">
                <div className="absolute inset-0 -z-20 bg-background" />
                <Gridlines rows={Math.ceil(CONTENT_START + contentRows + 1.5)} extendedRows={[2, 3]} />

                <main className="relative z-10">
                    <div className="centered-column">
                        <Grid cols={3} rows={[0.5, 1, 1, contentRows]}>
                            <PageNavigation
                                data-morph="nav"
                                col={1}
                                row={1}
                                links={[
                                    { href: '/#work', label: '{work}' },
                                    { href: '/#moreaboutme', label: '{more about me}' },
                                ]}
                            />
                            <Cell
                                col={3}
                                row={1}
                                stroke="r b l"
                                surface
                                className="flex items-center justify-end pr-3.5"
                            >
                                <Link
                                    href="/"
                                    onClick={back}
                                    className="text-base transition-colors hover:text-primary"
                                >
                                    ← back
                                </Link>
                            </Cell>

                            <Cell
                                data-morph="frame"
                                col={1}
                                row={3}
                                colSpan={3}
                                stroke="t r b l"
                                surface
                                className="flex flex-col justify-between py-2.5 pr-3 pl-3.5"
                            >
                                <h1>
                                    <span className="block text-base leading-6">
                                        <span data-morph="role" className="inline-block">
                                            {job.role} <span className="text-muted-foreground">@</span>
                                        </span>
                                    </span>
                                    <span
                                        data-morph="name"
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
                                        className="inline-flex items-baseline gap-1 transition-colors hover:text-primary"
                                    >
                                        {host(job.href)}
                                        <ExternalIcon />
                                    </a>
                                </div>
                            </Cell>

                            <Grid data-morph="content" col={1} row={4} colSpan={3} cols={3} rows={rows}>
                                <Cell
                                    col={1}
                                    row={1}
                                    colSpan={3}
                                    stroke="t r b l"
                                    surface
                                    className="flex flex-col justify-center"
                                >
                                    <ul
                                        ref={measureRef(0)}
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

                                <Cell col={1} row={bodyRow} colSpan={3} stroke="t r b l" surface>
                                    <div
                                        ref={measureRef(1)}
                                        className="job-body px-4 py-3.5"
                                        dangerouslySetInnerHTML={{ __html: job.body }}
                                    />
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
                                        <a
                                            href={`mailto:${SITE_EMAIL}`}
                                            className="flex items-center gap-2 text-base transition-colors hover:text-primary"
                                        >
                                            <MailIcon />
                                            contact me for references
                                        </a>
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
