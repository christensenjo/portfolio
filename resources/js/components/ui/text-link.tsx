import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/** Every text link: the surrounding text colour at rest, the accent on hover and keyboard focus. */
export const linkClassName =
    'rounded-sm transition-colors hover:text-primary-text focus-visible:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

/** For a link that wraps a whole row or card: put `group` on the link and this on its title. */
export const linkTitleClassName =
    'transition-colors group-hover:text-primary-text group-focus-visible:text-primary-text';

/** The ↗ after a text link that leaves the site. */
export const ExternalIcon = ({ className }: { className?: string }) => (
    <svg
        viewBox="0 0 10 10"
        className={cn('size-2.5 shrink-0 text-primary', className)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
    >
        <path d="M2 8 8 2M3.5 2H8v4.5" />
    </svg>
);

/** A text link off the site: it opens in a new tab and ends in a ↗. */
export const ExternalLink = ({ className, children, ...props }: ComponentProps<'a'>) => (
    <a
        target="_blank"
        rel="noopener noreferrer"
        className={cn(linkClassName, 'inline-flex items-baseline gap-1', className)}
        {...props}
    >
        {children}
        <ExternalIcon />
    </a>
);
