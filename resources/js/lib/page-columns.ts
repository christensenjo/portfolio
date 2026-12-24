import type { Breakpoint, Responsive } from '@/components/grid';

/** The wide pages' column count: 3 below `sm`, 5 from `sm`, 9 from `wide`. */
export type Columns = 3 | 5 | 9;

export const COLUMNS: Record<Breakpoint, Columns> = { base: 3, sm: 5, wide: 9 };

/** A responsive value worked out from the page grid's column count at each breakpoint. */
export const perColumns = <T>(value: (cols: Columns) => T): Responsive<T> => ({
    base: value(COLUMNS.base),
    sm: value(COLUMNS.sm),
    wide: value(COLUMNS.wide),
});

export const PAGE_COLUMNS = perColumns((cols) => cols);
