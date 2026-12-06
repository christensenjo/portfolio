import { Cell, Grid, type Placement } from '@/components/grid';
import { useTheme } from '@/hooks/use-theme';
import { CursorTrail, Dither, Shader, SimplexNoise, SolidColor } from 'shaders/react';

export const HeroVisual = (placement: Placement) => {
    const { primary } = useTheme();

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
                <Shader className="size-full">
                    <SolidColor color="#f1f9fe" />
                    <Dither blendMode="multiply" colorA={primary.hex} colorB="#ffffff00" pixelSize={4} threshold={0}>
                        <CursorTrail
                            colorA="#00aaff"
                            colorB="#ff00aa"
                            colorSpace="linear"
                            length={0.5}
                            radius={0.5}
                            shrink={1}
                        />
                        <SimplexNoise
                            balance={0.6}
                            colorA="#ffffff"
                            colorB="transparent"
                            contrast={0}
                            scale={-0.2}
                            seed={90}
                            speed={0.2}
                            visible={true}
                        />
                    </Dither>
                </Shader>
            </div>

            <Cell col={1} row={1} stroke="t r l" className="relative z-10" />
            <Cell col={1} row={2} stroke="b l" className="relative z-10" />
            <Cell col={2} row={2} stroke="t b" className="relative z-10" />
            <Cell col={3} row={2} stroke="t r b" className="relative z-10" />
        </Grid>
    );
};
