import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

export const badgeVariants = cva(
    'inline-flex w-fit shrink-0 items-center gap-1 rounded-sm border-(length:--stroke) px-1.5 py-0.5 text-sm leading-none font-medium whitespace-nowrap',
    {
        variants: {
            variant: {
                outline: 'border-border text-foreground',
                solid: 'border-primary bg-primary text-primary-foreground',
                // `--muted` is a translucent tint of the page colour, so it vanishes on the page; a foreground tint reads in both schemes.
                subtle: 'border-transparent bg-foreground/20 text-foreground',
            },
        },
        defaultVariants: {
            variant: 'outline',
        },
    },
);

export type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants>;

export const Badge = ({ className, variant, ...props }: BadgeProps) => (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
);
