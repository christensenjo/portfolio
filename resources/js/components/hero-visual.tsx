import { lazy, Suspense, useSyncExternalStore, type ComponentType } from 'react';

import { Cell, Grid, type Placement } from '@/components/grid';
import { useTheme } from '@/hooks/use-theme';

type Gpu = { requestAdapter(options?: { powerPreference?: 'high-performance' }): Promise<unknown> };

// `shaders` draws with WebGPU only, and its ~300 KB chunk takes a long task to evaluate, so it loads only in a
// browser that has a WebGPU adapter; elsewhere it would draw nothing. It has nothing to server-render either, and
// takes seconds to load in Node, so the shader only loads in the browser.
const HeroShader = lazy<ComponentType<{ color: string }>>(async () => {
    const gpu = (navigator as Navigator & { gpu?: Gpu }).gpu;
    const adapter = await gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
    return adapter ? import('@/components/hero-shader') : { default: () => null };
});

const subscribeToNothing = () => () => {};

export const HeroVisual = (placement: Placement) => {
    const { primary } = useTheme();
    const isClient = useSyncExternalStore(
        subscribeToNothing,
        () => true,
        () => false,
    );

    return (
        <Grid cols={3} rows={2} {...placement}>
            <div
                key={primary.name}
                className="pointer-events-none absolute inset-0"
                style={{
                    clipPath:
                        'polygon(0 0, var(--cell) 0, var(--cell) var(--cell), 100% var(--cell), 100% 100%, 0 100%)',
                }}
            >
                {isClient && (
                    <Suspense>
                        <HeroShader color={primary.hex} />
                    </Suspense>
                )}
            </div>

            <Cell col={1} row={1} stroke="t r l" className="relative z-10" />
            <Cell col={1} row={2} stroke="b l" className="relative z-10" />
            <Cell col={2} row={2} stroke="t b" className="relative z-10" />
            <Cell col={3} row={2} stroke="t r b" className="relative z-10" />
        </Grid>
    );
};
