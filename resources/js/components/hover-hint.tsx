import type { ComponentProps, ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type HoverHintProps = ComponentProps<typeof TooltipTrigger> & {
    hint: ReactNode;
    side?: ComponentProps<typeof TooltipContent>['side'];
    align?: ComponentProps<typeof TooltipContent>['align'];
    /** Gap between the trigger and the hint, in pixels. */
    sideOffset?: number;
    /** Milliseconds the pointer rests on the trigger before the hint opens; focus opens it at once. */
    delay?: number;
    /** Classes for the hint itself, such as a max width for long text. */
    hintClassName?: string;
};

/** The "there's more here" hint. The trigger is a button unless `render` makes it a link, e.g. `render={<Link href="/work/primestats" />}`. */
export const HoverHint = ({
    hint,
    side,
    align,
    sideOffset = 8,
    delay,
    hintClassName,
    children,
    ...trigger
}: HoverHintProps) => (
    // UI SDK only guesses label vs description in the browser; pinning it keeps server-rendered HTML right before hydration.
    <Tooltip type="description" delay={delay}>
        <TooltipTrigger {...trigger}>{children}</TooltipTrigger>
        <TooltipContent side={side} align={align} sideOffset={sideOffset} className={hintClassName}>
            {hint}
        </TooltipContent>
    </Tooltip>
);
