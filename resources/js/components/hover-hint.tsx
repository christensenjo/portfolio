import type { ComponentProps, ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type HoverHintProps = ComponentProps<typeof TooltipTrigger> & {
    hint: ReactNode;
    side?: ComponentProps<typeof TooltipContent>['side'];
};

/**
 * The "there's more here" hint: a few words shown when the pointer rests on the trigger or keyboard focus reaches it.
 * The trigger is a button unless `render` makes it a link, e.g. `render={<Link href="/work/primestats" />}`.
 */
export const HoverHint = ({ hint, side = 'top', children, ...trigger }: HoverHintProps) => (
    // The trigger always has its own text, so the hint describes it rather than naming it, from the first HTML.
    <Tooltip type="description">
        <TooltipTrigger {...trigger}>{children}</TooltipTrigger>
        <TooltipContent side={side} sideOffset={8}>
            {hint}
        </TooltipContent>
    </Tooltip>
);
