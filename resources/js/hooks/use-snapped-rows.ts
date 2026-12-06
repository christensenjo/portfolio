import { useLayoutEffect, useRef, useState } from 'react';

// A block's height snapped up to whole half-cells, so the next block starts on a gridline. The extra pixels
// cover the cell's stroke, which straddles its edge and eats into the track.
const snap = (height: number, cell: number, stroke: number) =>
    Math.max(0.5, Math.ceil((height + stroke * 1.5) / (cell / 2) - 0.02) / 2);

const cssPixels = (name: string, fallback: number) =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || fallback;

/**
 * Row sizes (in cell units) for blocks whose height comes from their content. Render with `estimates` first,
 * which keeps server and client output identical; the measured sizes replace them before the first paint and
 * follow font loads and resizes.
 */
export const useSnappedRows = (estimates: number[]) => {
    const [rows, setRows] = useState(estimates);
    const elements = useRef<(HTMLElement | null)[]>([]);

    useLayoutEffect(() => {
        const measure = () => {
            const cell = cssPixels('--cell', 123);
            const stroke = cssPixels('--stroke', 2);

            setRows((previous) => {
                const next = previous.map((size, index) => {
                    const element = elements.current[index];
                    return element ? snap(element.offsetHeight, cell, stroke) : size;
                });
                return next.every((size, index) => size === previous[index]) ? previous : next;
            });
        };

        measure();
        const observer = new ResizeObserver(measure);
        elements.current.forEach((element) => element && observer.observe(element));

        return () => observer.disconnect();
    }, []);

    // One stable callback per block, so React doesn't detach and reattach them on every render.
    const [refs] = useState(() =>
        estimates.map((_, index) => (element: HTMLElement | null) => {
            elements.current[index] = element;
        }),
    );

    return [rows, (index: number) => refs[index]] as const;
};
