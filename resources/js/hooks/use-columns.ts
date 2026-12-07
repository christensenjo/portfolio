import { useMediaQuery } from '@/hooks/use-media-query';

// Breakpoints for the wide page grid: 9 columns fit from `--container-footer` (1152px), 5 from `sm`.
const WIDE = '(min-width: 1152px)';
const MEDIUM = '(min-width: 640px)';

export type Columns = 3 | 5 | 9;

/** How many cell columns the wide page grid has at the current viewport: 9, 5 or 3. The server renders 9. */
export const useColumns = (): Columns => {
    const wide = useMediaQuery(WIDE, true);
    const medium = useMediaQuery(MEDIUM, true);
    if (wide) return 9;
    return medium ? 5 : 3;
};
