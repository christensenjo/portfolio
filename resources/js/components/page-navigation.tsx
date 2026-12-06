import { Link } from '@inertiajs/react';
import { useState, type MouseEvent } from 'react';

import { Cell, type Placement } from '@/components/grid';
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from '@/components/ui/navigation-menu';

type NavLink = {
    href: string;
    label: string;
};

type PageNavigationProps = Placement & {
    links: NavLink[];
    'data-job-part'?: string;
};

const scrollToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(event.currentTarget.hash.slice(1));
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/** The `<?` menu: in-page links in a panel that opens below its cell. */
export const PageNavigation = ({ links, 'data-job-part': morph, ...placement }: PageNavigationProps) => {
    // The panel lines up with the cell's outer stroke rather than the trigger inside it.
    const [cell, setCell] = useState<HTMLDivElement | null>(null);

    return (
        <Cell ref={setCell} data-job-part={morph} {...placement} stroke="r b l" surface>
            <NavigationMenu aria-label="Navigation" openOnHover={false} className="h-full">
                <NavigationMenuList className="h-full">
                    <NavigationMenuItem className="w-full">
                        <NavigationMenuTrigger
                            aria-label="Open navigation menu"
                            className="h-full w-full justify-start pl-4 text-lg"
                        >
                            {'<?'}
                        </NavigationMenuTrigger>
                        <NavigationMenuContent
                            anchor={cell}
                            side="bottom"
                            align="start"
                            sideOffset={8}
                            className="w-48 p-3 text-sm"
                        >
                            <ul className="grid gap-2">
                                {links.map((link) => (
                                    <li key={link.href}>
                                        {link.href.startsWith('#') ? (
                                            <NavigationMenuLink href={link.href} onClick={scrollToSection}>
                                                {link.label}
                                            </NavigationMenuLink>
                                        ) : (
                                            <NavigationMenuLink render={<Link href={link.href} />}>
                                                {link.label}
                                            </NavigationMenuLink>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </NavigationMenuContent>
                    </NavigationMenuItem>
                </NavigationMenuList>
            </NavigationMenu>
        </Cell>
    );
};
