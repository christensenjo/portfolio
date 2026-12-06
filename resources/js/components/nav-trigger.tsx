import { useCallback, useEffect, useRef, useState } from 'react';

import { Cell, type Placement } from '@/components/grid';

type NavLink = {
    href: string;
    label: string;
};

type NavTriggerProps = Placement & {
    links: NavLink[];
};

export const NavTrigger = ({ links, ...placement }: NavTriggerProps) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    const closeMenu = useCallback(() => {
        setOpen(false);
        buttonRef.current?.focus();
    }, []);

    const scrollToSection = useCallback((href: string) => {
        const targetId = href.replace('#', '');
        const element = document.getElementById(targetId);

        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        setOpen(false);
    }, []);

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            if (!containerRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && open) {
                closeMenu();
            }
        };

        document.addEventListener('mousedown', handleClick);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClick);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, closeMenu]);

    return (
        <Cell ref={containerRef} {...placement} stroke="r b l" surface className="relative">
            <button
                ref={buttonRef}
                type="button"
                className="flex h-full w-full cursor-pointer items-center justify-start pl-4 text-lg transition-colors hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label="Open navigation menu"
            >
                {'<?'}
            </button>

            {open ? (
                <nav
                    className="absolute top-[calc(100%+var(--stroke))] -left-(--stroke) z-20 mt-2 w-48 border-2 border-border bg-background p-3 text-sm"
                    role="menu"
                    aria-label="Navigation"
                >
                    <div className="grid gap-2">
                        {links.map((link) => (
                            <button
                                key={link.href}
                                type="button"
                                className="cursor-pointer rounded-sm text-left text-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                role="menuitem"
                                onClick={() => scrollToSection(link.href)}
                            >
                                {link.label}
                            </button>
                        ))}
                    </div>
                </nav>
            ) : null}
        </Cell>
    );
};
