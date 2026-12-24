import { useEffect, useRef, useState } from 'react';

import { Cell } from '@/components/grid';
import { Label } from '@/components/system/parts';
import { useTheme } from '@/hooks/use-theme';
import { perColumns, type Columns } from '@/lib/page-columns';
import { cn } from '@/lib/utils';

const SEMANTIC = [
    'background',
    'foreground',
    'primary',
    'primary-foreground',
    'muted-foreground',
    'border',
    'gridline',
    'ring',
    'destructive',
    'secondary',
    'muted',
    'accent',
    'input',
];
const BRAND = ['base', 'dark', 'primary-vue', 'primary-laravel', 'primary-tailwind'];
const TRANSLUCENT = new Set(['gridline', 'secondary', 'muted', 'accent', 'input']);

const SWATCHES = [
    ...SEMANTIC.map((token) => ({ token, name: `--color-${token}` })),
    ...BRAND.map((token) => ({ token, name: `--${token}` })),
];

export const colorRows = (cols: Columns) => [0.5, 0.5, ...Array<number>(Math.ceil(SWATCHES.length / cols)).fill(1)];

export const ColorSwatches = () =>
    SWATCHES.map(({ token, name }, index) => (
        <Cell
            key={token}
            col={perColumns((cols) => (index % cols) + 1)}
            row={perColumns((cols) => Math.floor(index / cols) + 3)}
            stroke="t r b l"
            surface
            className="flex flex-col"
        >
            <Swatch token={token} name={name} />
        </Cell>
    ));

const Swatch = ({ token, name }: { token: string; name: string }) => {
    const fill = useRef<HTMLElement>(null);
    const value = useComputedColor(fill);

    return (
        <>
            <div
                className={cn(
                    'relative flex-1',
                    // A 20% tint vanishes on its own page colour, so it sits over both page colours.
                    TRANSLUCENT.has(token) && 'bg-[linear-gradient(90deg,var(--base)_50%,var(--dark)_50%)]',
                )}
            >
                <i ref={fill} className="absolute inset-0" style={{ background: `var(--${token})` }} />
            </div>
            <div className="h-[58px] border-t-(length:--stroke) border-border px-2 pt-1.5 pb-2">
                <b className="block font-mono text-[11px] leading-[14px] font-medium wrap-anywhere">{name}</b>
                <Label>{value}</Label>
            </div>
        </>
    );
};

// Reads the resolved colour back, so the label follows the scheme and accent the page is showing...
const useComputedColor = (element: React.RefObject<HTMLElement | null>) => {
    const { isDark, primary } = useTheme();
    const [value, setValue] = useState('');

    useEffect(() => {
        if (element.current) setValue(formatColor(getComputedStyle(element.current).backgroundColor));
    }, [element, isDark, primary.name]);

    return value;
};

const formatColor = (color: string) => {
    const [r, g, b, alpha] = color.match(/[\d.]+/g)?.map(Number) ?? [];
    if (b === undefined) return color;

    const hex = `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;

    return alpha === undefined || alpha === 1 ? hex : `${hex} / ${Math.round(alpha * 100)}%`;
};
