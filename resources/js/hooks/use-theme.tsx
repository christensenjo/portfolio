import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AccentName = 'vue' | 'laravel' | 'tailwind';

type PrimaryOption = {
    name: AccentName;
    // WebGL shaders can't read CSS variables, so the hex mirrors `--primary-<name>` in app.css.
    hex: string;
};

type ThemeContextValue = {
    isDark: boolean;
    primary: PrimaryOption;
    toggleTheme: (origin?: { x: number; y: number }) => void;
    setAccent: (name: AccentName) => void;
};

// The root view's inline script picks from these names in this order, so keep them in step.
export const primaryOptions: PrimaryOption[] = [
    { name: 'vue', hex: '#3fb27f' },
    { name: 'laravel', hex: '#f23b2f' },
    { name: 'tailwind', hex: '#36b7f0' },
];

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [primary, setPrimary] = useState<PrimaryOption>(primaryOptions[0]);
    const [isDark, setIsDark] = useState(false);

    // The root view's inline script sets the scheme and accent before first paint. The server can't know either,
    // so state starts at the defaults to hydrate cleanly, then syncs here.
    useEffect(() => {
        const root = document.documentElement;

        setIsDark(root.classList.contains('dark'));
        setPrimary(primaryOptions.find((option) => option.name === root.dataset.accent) ?? primaryOptions[0]);
    }, []);

    const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
        const root = document.documentElement;
        const updateTheme = () => {
            root.classList.toggle('dark');
            const newIsDark = root.classList.contains('dark');
            setIsDark(newIsDark);
            root.style.colorScheme = newIsDark ? 'dark' : 'light';

            const themeColorMeta = document.getElementById('theme-color-meta') as HTMLMetaElement | null;
            if (themeColorMeta) {
                themeColorMeta.content = newIsDark ? '#111212' : '#f1f9fe';
            }
        };

        const doc = document as Document & {
            startViewTransition?: (callback: () => void) => { ready: Promise<void> };
        };

        if (!doc.startViewTransition) {
            updateTheme();
            return;
        }

        const { x, y } = origin ?? { x: window.innerWidth - 32, y: 32 };
        const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

        // A passions morph in flight would otherwise lend its named layers to this snapshot (see passions.tsx).
        delete root.dataset.morph;
        const transition = doc.startViewTransition(() => {
            updateTheme();
        });

        void transition.ready.then(() => {
            root.animate(
                {
                    clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
                },
                {
                    duration: 500,
                    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    pseudoElement: '::view-transition-new(root)',
                } as KeyframeAnimationOptions & { pseudoElement: string },
            );
        });
    }, []);

    const setAccent = useCallback((name: AccentName) => {
        const next = primaryOptions.find((option) => option.name === name) ?? primaryOptions[0];
        setPrimary(next);
        document.documentElement.dataset.accent = next.name;
    }, []);

    const value = useMemo(
        () => ({
            isDark,
            primary,
            toggleTheme,
            setAccent,
        }),
        [isDark, primary, toggleTheme, setAccent],
    );

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }

    return context;
};
