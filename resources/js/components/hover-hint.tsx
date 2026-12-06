import type { ComponentProps, ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type HoverHintProps = ComponentProps<typeof TooltipTrigger> & {
    hint: ReactNode;
    side?: ComponentProps<typeof TooltipContent>['side'];
};

/** The "there's more here" hint. The trigger is a button unless `render` makes it a link, e.g. `render={<Link href="/work/primestats" />}`. */
export const HoverHint = ({ hint, side, children, ...trigger }: HoverHintProps) => (
    // UI SDK only guesses label vs description in the browser; pinning it keeps server-rendered HTML right before hydration.
    <Tooltip type="description">
        <TooltipTrigger {...trigger}>{children}</TooltipTrigger>
        <TooltipContent side={side} sideOffset={8}>
            {hint}
        </TooltipContent>
    </Tooltip>
);
