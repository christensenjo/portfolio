import { CursorTrail, Dither, Shader, SimplexNoise, SolidColor } from 'shaders/react';

export default function HeroShader({ color }: { color: string }) {
    return (
        <Shader className="size-full">
            <SolidColor color="#f1f9fe" />
            <Dither blendMode="multiply" colorA={color} colorB="#ffffff00" pixelSize={4} threshold={0}>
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
    );
}
