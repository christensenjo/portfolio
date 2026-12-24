import { Toggle as TogglePart, ToggleIcon as ToggleIconPart } from '@ui-sdk/react/toggle';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// UI SDK also accepts a function of state for `className`; these parts take a string so `cn` can merge it.
type Styled<P> = Omit<P, 'className'> & { className?: string };

export const Toggle = ({ className, ...props }: Styled<ComponentProps<typeof TogglePart>>) => (
    <TogglePart
        className={cn(
            'group/toggle cursor-pointer rounded-sm text-foreground transition-colors hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            className,
        )}
        {...props}
    />
);

export const ToggleIcon = (props: Styled<ComponentProps<typeof ToggleIconPart>>) => <ToggleIconPart {...props} />;
