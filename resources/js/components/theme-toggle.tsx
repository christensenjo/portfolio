import { Toggle, ToggleIcon } from '@/components/ui/toggle';
import { useTheme } from '@/hooks/use-theme';

type IconProps = {
    className?: string;
};

const SunIcon = ({ className = 'size-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
);

const MoonIcon = ({ className = 'size-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
    </svg>
);

// A click made by a key or assistive tech has `detail` 0 and no real position, so the reveal grows from the centre of the button.
const pressOrigin = (event?: Event) => {
    if (event instanceof MouseEvent && event.detail > 0) {
        return { x: event.clientX, y: event.clientY };
    }

    const rect = event?.target instanceof Element ? event.target.closest('button')?.getBoundingClientRect() : undefined;

    return rect && { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
};

/** The dark theme switch: a Toggle that is pressed while the page is dark. */
export const ThemeToggle = () => {
    const { isDark, toggleTheme } = useTheme();

    return (
        <Toggle
            className="p-3"
            aria-label="Dark theme"
            pressed={isDark}
            onPressedChange={(_, { event }) => toggleTheme(pressOrigin(event))}
        >
            <ToggleIcon>
                {/* Keyed to the `dark` class, not `data-pressed`, so server-rendered HTML shows the right icon before hydration */}
                <SunIcon className="size-5 dark:hidden" />
                <MoonIcon className="size-5 not-dark:hidden" />
            </ToggleIcon>
        </Toggle>
    );
};

/** Sun while unpressed, moon while pressed, read from the Toggle around it; for Toggles that aren't the live theme switch. */
export const ThemeIcons = () => (
    <ToggleIcon>
        <SunIcon className="size-5 group-data-pressed/toggle:hidden" />
        <MoonIcon className="size-5 group-not-data-pressed/toggle:hidden" />
    </ToggleIcon>
);
