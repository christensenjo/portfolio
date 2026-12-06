import {
    Tooltip as TooltipRoot,
    TooltipContent as TooltipContentPart,
    TooltipTrigger as TooltipTriggerPart,
} from '@ui-sdk/react/tooltip';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// UI SDK also accepts a function of state for `className`; these parts take a string so `cn` can merge it.
type Styled<P> = Omit<P, 'className'> & { className?: string };

export const Tooltip = (props: ComponentProps<typeof TooltipRoot>) => <TooltipRoot {...props} />;

export const TooltipTrigger = ({ className, ...props }: Styled<ComponentProps<typeof TooltipTriggerPart>>) => (
    <TooltipTriggerPart
        className={cn(
            'cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            className,
        )}
        {...props}
    />
);

// Fades and grows out of its trigger; with reduced motion it only fades, and a tooltip that opens at once
// because another was just open (`data-instant`) skips the transition.
export const TooltipContent = ({ className, ...props }: Styled<ComponentProps<typeof TooltipContentPart>>) => (
    <TooltipContentPart
        className={cn(
            'origin-(--transform-origin) border-(length:--stroke) border-border bg-background px-2 py-1 text-sm text-foreground',
            'transition-[opacity,scale] duration-150 ease-out data-ending-style:opacity-0 data-instant:transition-none data-starting-style:opacity-0',
            'motion-safe:data-ending-style:scale-95 motion-safe:data-starting-style:scale-95',
            className,
        )}
        {...props}
    />
);
