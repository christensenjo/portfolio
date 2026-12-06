import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Cell } from '@/components/grid';
import { Label } from '@/components/system/parts';
import type { Columns } from '@/hooks/use-columns';
import { cn } from '@/lib/utils';

export const typeRows = (cols: Columns) => (cols === 9 ? [0.5, 0.5, 1, 1] : [0.5, 0.5, 1, 1, 1, 1, 1]);

const TEXT_SIZES = [
    { token: '--text-xl', size: '20/28', className: 'text-xl font-title font-bold' },
    { token: '--text-lg', size: '18/28', className: 'text-lg' },
    { token: '--text-base', size: '16/24', className: 'text-base' },
    { token: '--text-sm', size: '14/20', className: 'text-sm' },
];

const LENGTHS = [
    { token: '--cell', width: 'var(--cell)', height: 'h-2.5' },
    { token: '--cell-half', width: 'var(--cell-half)', height: 'h-2.5' },
    { token: '--cell-half-other', width: 'var(--cell-half-other)', height: 'h-2.5' },
    { token: '--stroke', width: 'var(--stroke)', height: 'h-(--stroke)' },
];

const TypeSample = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="flex items-baseline gap-4">
        <Label className="w-30 shrink-0">{label}</Label>
        {children}
    </div>
);

export const TypeAndSpacing = ({ cols }: { cols: Columns }) => (
    <>
        <Cell
            col={1}
            row={3}
            colSpan={cols === 9 ? 5 : cols}
            rowSpan={cols === 9 ? 2 : 3}
            stroke="t r b l"
            surface
            className="flex flex-col justify-center gap-2.5 px-4 py-3"
        >
            {TEXT_SIZES.map(({ token, size, className }) => (
                <TypeSample key={token} label={`${token} ${size}`}>
                    <span className={cn('min-w-0', className)}>PLACEHOLDER: specimen</span>
                </TypeSample>
            ))}
            <TypeSample label=".font-title">
                <span
                    className={cn(
                        'font-title font-bold',
                        cols === 9 ? 'text-[44px] leading-12' : 'text-[28px] leading-9',
                    )}
                >
                    {'{ PLACEHOLDER }'}
                </span>
            </TypeSample>
            <TypeSample label="--font-mono">
                <code className="font-mono text-sm">{'<Cell stroke="t r b l" />'}</code>
            </TypeSample>
        </Cell>

        <Cell
            col={cols === 9 ? 6 : 1}
            row={cols === 9 ? 3 : 6}
            colSpan={cols === 9 ? 4 : cols}
            rowSpan={2}
            stroke={cols === 9 ? 't r b' : 't r b l'}
            surface
            className="flex flex-col justify-center gap-3.5 px-4 py-3"
        >
            {LENGTHS.map(({ token, width, height }) => (
                <LengthBar key={token} token={token} width={width} height={height} />
            ))}
            <RadiusSample />
        </Cell>
    </>
);

// Each bar prints its own measured width, so the numbers can't drift from the tokens...
const LengthBar = ({ token, width, height }: { token: string; width: string; height: string }) => {
    const bar = useRef<HTMLElement>(null);
    const [measured, setMeasured] = useState('');

    useEffect(() => {
        if (bar.current) setMeasured(`${bar.current.getBoundingClientRect().width}px`);
    }, []);

    return (
        <div className="flex items-center gap-3">
            <TokenName token={token} value={measured} />
            <i ref={bar} aria-hidden="true" className={cn('bg-primary', height)} style={{ width }} />
        </div>
    );
};

const RadiusSample = () => {
    const [radius, setRadius] = useState('');

    useEffect(() => {
        setRadius(getComputedStyle(document.documentElement).getPropertyValue('--radius').trim());
    }, []);

    return (
        <div className="flex items-center gap-3">
            <TokenName token="--radius" value={radius} />
            <i aria-hidden="true" className="h-[22px] w-10 rounded-(--radius) border-(length:--stroke) border-border" />
        </div>
    );
};

const TokenName = ({ token, value }: { token: string; value: string }) => (
    <Label className="w-33 shrink-0">
        {token} <b className="font-medium text-foreground">{value}</b>
    </Label>
);
