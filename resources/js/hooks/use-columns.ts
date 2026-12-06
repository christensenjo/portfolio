import { useSyncExternalStore } from 'react';

// Breakpoints for the wide page grid: 9 columns fit from `--container-footer` (1152px), 5 from `sm`.
const WIDE = '(min-width: 1152px)';
const MEDIUM = '(min-width: 640px)';

const subscribe = (onChange: () => void) => {
    const queries = [WIDE, MEDIUM].map((query) => window.matchMedia(query));
    queries.forEach((query) => query.addEventListener('change', onChange));

    return () => queries.forEach((query) => query.removeEventListener('change', onChange));
};

export type Columns = 3 | 5 | 9;

const columns = (): Columns => {
    if (window.matchMedia(WIDE).matches) return 9;
    if (window.matchMedia(MEDIUM).matches) return 5;
    return 3;
};

/** How many cell columns the wide page grid has at the current viewport: 9, 5 or 3. */
export const useColumns = () => useSyncExternalStore(subscribe, columns, (): Columns => 9);
