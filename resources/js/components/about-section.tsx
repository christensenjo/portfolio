import { Link } from '@inertiajs/react';

import { Cell, Grid } from '@/components/grid';
import { PassionList } from '@/components/passions';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { onPlainClick, openMe } from '@/lib/job-morph';

const EducationIcon = ({ className = 'size-5' }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
            d="M23.25 9.00501L12 14.26L0.75 9.00501L12 3.75L23.25 9.00501ZM23.25 9.00501V15.261M4.75002 10.9756V15.4507C4.75002 16.1906 5.15773 16.8702 5.81023 17.2178L11.0602 20.0152C11.6477 20.3283 12.3523 20.3283 12.9398 20.0152L18.1898 17.2178C18.8423 16.8702 19.25 16.1906 19.25 15.4507V10.9756"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const AccomplishmentsIcon = ({ className = 'size-5' }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
            d="M22.25 12C22.25 14.3472 20.3472 16.25 18 16.25C15.6528 16.25 13.75 14.3472 13.75 12C13.75 9.65279 15.6528 7.75 18 7.75C20.3472 7.75 22.25 9.65279 22.25 12Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <path
            d="M6 16.25C8.34721 16.25 10.25 14.3472 10.25 12C10.25 9.65279 8.34721 7.75 6 7.75C3.65279 7.75 1.75 9.65279 1.75 12C1.75 14.3472 3.65279 16.25 6 16.25Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <path d="M0.75 9.75H2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M22 9.75H23.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path
            d="M14.0599 9.28239C13.4494 8.94319 12.7466 8.75 11.9987 8.75C11.2508 8.75 10.548 8.94319 9.9375 9.28239"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const PassionsIcon = ({ className = 'size-5' }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
            d="M21.25 12C21.25 17.1086 17.1086 21.25 12 21.25C6.89137 21.25 2.75 17.1086 2.75 12C2.75 6.89137 6.89137 2.75 12 2.75C17.1086 2.75 21.25 6.89137 21.25 12Z"
            stroke="currentColor"
            strokeWidth="1.5"
        />
        <path d="M2.75 12H21.25" stroke="currentColor" strokeWidth="1.5" />
        <path
            d="M18.4597 6C17.0818 7.61524 16.25 9.71048 16.25 12C16.25 14.2895 17.0818 16.3848 18.4597 18"
            stroke="currentColor"
            strokeWidth="1.5"
        />
        <path
            d="M5.53906 18C6.91696 16.3848 7.74876 14.2895 7.74876 12C7.74876 9.71048 6.91696 7.61524 5.53906 6"
            stroke="currentColor"
            strokeWidth="1.5"
        />
        <path d="M12 3V21" stroke="currentColor" strokeWidth="1.5" />
    </svg>
);

export const AboutSection = () => {
    return (
        <Grid cols={3} rows={[0.5, 0.5, 1, 0.5, 1, 0.5, 0.5, 1]}>
            <Cell data-page-part="header" col={1} row={1} colSpan={3} stroke="t r b l" surface>
                <h2 className="h-full">
                    <Tooltip>
                        <TooltipTrigger
                            render={<Link href="/me" onClick={onPlainClick(() => openMe())} />}
                            className="flex h-full w-full items-center px-3 font-title text-xl font-bold text-balance decoration-foreground/60 decoration-dashed underline-offset-4 hover:underline focus-visible:underline"
                        >
                            {'{ more about me }'}
                        </TooltipTrigger>
                        <TooltipContent side="top" align="start">
                            PLACEHOLDER: hint
                        </TooltipContent>
                    </Tooltip>
                </h2>
            </Cell>

            <Cell col={2} row={3} colSpan={2} stroke="t r b l" surface className="relative">
                <span className="absolute top-1.5 left-2 flex size-6 items-center justify-center text-primary">
                    <EducationIcon />
                </span>
            </Cell>
            <Cell
                col={2}
                row={3}
                colSpan={2}
                className="relative flex flex-col justify-center px-3 text-right text-base leading-snug"
            >
                <p>utah state university</p>
                <p>BS computer science 2022</p>
                <p>magna cum laude</p>
            </Cell>

            <Cell col={1} row={5} colSpan={2} stroke="t r b l" surface className="relative">
                <span className="absolute right-2 bottom-2 flex size-6 items-center justify-center text-primary">
                    <AccomplishmentsIcon />
                </span>
            </Cell>
            <Cell col={1} row={5} colSpan={2} className="relative p-3 text-base leading-snug">
                <p className="mb-2">member of first high-school age google developer group</p>
                <p>data science club leadership at usu</p>
            </Cell>

            <Cell col={2} row={7} colSpan={2} rowSpan={2} stroke="t r b l" surface className="relative">
                <span className="absolute top-2 left-2 flex size-6 items-center justify-center text-primary">
                    <PassionsIcon />
                </span>
            </Cell>
            <Cell
                col={2}
                row={7}
                colSpan={2}
                rowSpan={2}
                className="relative flex flex-col justify-center space-y-1 p-3 text-right text-base leading-relaxed"
            >
                <p className="mb-1">also passionate about:</p>
                <PassionList />
            </Cell>
        </Grid>
    );
};
