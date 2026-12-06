import { lazy, Suspense, useSyncExternalStore } from 'react';

import { Cell, Grid, type Placement } from '@/components/grid';
import { useTheme } from '@/hooks/use-theme';

// WebGL has nothing to server-render, and `shaders` takes seconds to load in Node, so the shader only loads in the browser.
const HeroShader = lazy(() => import('@/components/hero-shader'));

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
