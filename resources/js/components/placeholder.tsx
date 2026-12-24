import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/** Copy Joel hasn't written yet: visible, and easy to find with a search for PLACEHOLDER. */
export const Placeholder = ({ children, className }: { children: ReactNode; className?: string }) => (
    <span className={cn('text-muted-foreground italic', className)}>PLACEHOLDER: {children}</span>
);
