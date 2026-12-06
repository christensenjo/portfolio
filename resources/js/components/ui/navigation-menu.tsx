import {
    NavigationMenu as NavigationMenuRoot,
    NavigationMenuContent as NavigationMenuContentPart,
    NavigationMenuItem as NavigationMenuItemPart,
    NavigationMenuLink as NavigationMenuLinkPart,
    NavigationMenuList as NavigationMenuListPart,
    NavigationMenuTrigger as NavigationMenuTriggerPart,
} from '@ui-sdk/react/navigation-menu';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// UI SDK also accepts a function of state for `className`; these parts take a string so `cn` can merge it.
type Styled<P> = Omit<P, 'className'> & { className?: string };

export const NavigationMenu = (props: ComponentProps<typeof NavigationMenuRoot>) => <NavigationMenuRoot {...props} />;

export const NavigationMenuList = ({ className, ...props }: Styled<ComponentProps<typeof NavigationMenuListPart>>) => (
    <NavigationMenuListPart className={cn('flex', className)} {...props} />
);

export const NavigationMenuItem = (props: ComponentProps<typeof NavigationMenuItemPart>) => (
    <NavigationMenuItemPart {...props} />
);

export const NavigationMenuTrigger = ({
    className,
    ...props
}: Styled<ComponentProps<typeof NavigationMenuTriggerPart>>) => (
    <NavigationMenuTriggerPart
        className={cn(
            'flex cursor-pointer items-center transition-colors hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
            className,
        )}
        {...props}
    />
);

export const NavigationMenuContent = ({
    className,
    ...props
}: Styled<ComponentProps<typeof NavigationMenuContentPart>>) => (
    <NavigationMenuContentPart
        className={cn(
            'w-48 border-(length:--stroke) border-border bg-background p-3 text-sm text-foreground',
            className,
        )}
        {...props}
    />
);

export const NavigationMenuLink = ({ className, ...props }: Styled<ComponentProps<typeof NavigationMenuLinkPart>>) => (
    <NavigationMenuLinkPart
        className={cn(
            'block cursor-pointer rounded-sm text-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            className,
        )}
        {...props}
    />
);
