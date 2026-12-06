import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { CursorTrail, Dither, Shader, SimplexNoise, SolidColor } from 'shaders/react';

type HeroVisualProps = {
    className?: string;
};

export const HeroVisual = ({ className }: HeroVisualProps) => {
    const { primary } = useTheme();

    return (
        <div className={cn('relative grid grid-cols-3 grid-rows-2', className)}>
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

            <div className="relative z-10 col-start-1 row-start-1 -m-px border-t-2 border-r-2 border-l-2 border-border" />
            <div className="col-span-2 col-start-2 row-start-1" />
            <div className="relative z-10 col-start-1 row-start-2 -m-px border-b-2 border-l-2 border-border" />
            <div className="relative z-10 col-start-2 row-start-2 -m-px border-t-2 border-b-2 border-border" />
            <div className="relative z-10 col-start-3 row-start-2 -m-px border-t-2 border-r-2 border-b-2 border-border" />
        </div>
    );
};
