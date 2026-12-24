import { Link } from '@inertiajs/react';
import type { MouseEvent } from 'react';

import { Cell, type Placement } from '@/components/grid';

type BackCellProps = Placement & {
    href: string;
    /** The accessible name; the visible `< - -` means nothing read aloud. */
    label: string;
    onClick?: (event: MouseEvent) => void;
    'data-job-part'?: string;
};

/** The top-left cell on pages under the homepage: where the `<?` menu sits on `/`, a link back up. */
export const BackCell = ({ href, label, onClick, 'data-job-part': morph, ...placement }: BackCellProps) => (
    <Cell data-job-part={morph} {...placement} stroke="r b l" surface>
        <Link
            href={href}
            onClick={onClick}
            aria-label={label}
            className="flex h-full w-full items-center pl-4 text-lg transition-colors hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
            {'< - -'}
        </Link>
    </Cell>
);
