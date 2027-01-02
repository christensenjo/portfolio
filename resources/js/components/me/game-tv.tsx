import { useEffect, useRef, useState } from 'react';

import { useMediaQuery } from '@/hooks/use-media-query';

export type Channel = { name: string; caption: string; screen: string };

// The scene is drawn at the cell's size, 3 cells by 2.5, so a unit is about a pixel.
const SCENE = { width: 369, height: 307.5 };
const SCREEN = { left: 54, top: 24, width: 261, height: 147 };
const BEZEL = { left: 42, top: 12, width: 285, height: 181 };
const STAND_TOP = BEZEL.top + BEZEL.height + 18;
const SHELF = STAND_TOP + 78;

// How long the set sits on static at first, on each game, and between games.
const WARM_UP = 1200;
const ON_AIR = 4500;
const BURST = 450;

const across = (units: number) => `${(units / SCENE.width) * 100}%`;
const down = (units: number) => `${(units / SCENE.height) * 100}%`;

const after = (channel: number | null, count: number) => ((channel ?? -1) + 1) % count;

/**
 * A TV on a media shelf, with a console and controller underneath, flicking through Joel's favorites between bursts of
 * static. Pressing the screen changes the channel; under reduced motion the static holds still and only that does.
 */
export const GameTv = ({ channels }: { channels: Channel[] }) => {
    const moving = useMediaQuery('(prefers-reduced-motion: no-preference)');
    const [channel, setChannel] = useState<number | null>(null);
    const [tuning, setTuning] = useState(false);
    const [onScreen, setOnScreen] = useState(false);
    const screen = useRef<HTMLButtonElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);

    const showing = channel === null || tuning ? null : channels[channel];

    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined' || !screen.current) return;
        const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
        observer.observe(screen.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!moving || !onScreen) return;
        const timer = window.setTimeout(
            () => {
                if (tuning) {
                    setChannel((current) => after(current, channels.length));
                    setTuning(false);
                } else {
                    setTuning(true);
                }
            },
            tuning ? BURST : channel === null ? WARM_UP : ON_AIR,
        );
        return () => window.clearTimeout(timer);
    }, [moving, onScreen, tuning, channel, channels.length]);

    useEffect(() => {
        const context = canvas.current?.getContext('2d');
        if (!context || showing) return;
        const noise = context.createImageData(canvas.current!.width, canvas.current!.height);
        noise.data.fill(255);
        const draw = () => {
            for (let pixel = 0; pixel < noise.data.length; pixel += 4) {
                const shade = Math.random() ** 1.6 * 235;
                noise.data[pixel] = noise.data[pixel + 1] = noise.data[pixel + 2] = shade;
            }
            context.putImageData(noise, 0, 0);
        };
        draw();
        if (!moving || !onScreen) return;

        let frame = 0;
        let last = 0;
        const tick = (time: number) => {
            // About 24 frames a second reads as static without drawing every frame.
            if (time - last > 40) {
                draw();
                last = time;
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [showing, moving, onScreen]);

    const changeChannel = () => {
        if (!moving) setChannel(after(channel, channels.length));
        else setTuning(true);
    };

    return (
        <div className="relative size-full">
            <Set />
            <button
                ref={screen}
                type="button"
                onClick={changeChannel}
                aria-label={`Change channel, now ${showing ? `showing ${showing.name}` : 'static'}`}
                className="absolute cursor-pointer overflow-hidden rounded-[3px] bg-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                style={{
                    left: across(SCREEN.left),
                    top: down(SCREEN.top),
                    width: across(SCREEN.width),
                    height: down(SCREEN.height),
                }}
            >
                {channels.map(({ name, screen: src }) => (
                    <img
                        key={name}
                        src={src}
                        alt=""
                        width={640}
                        height={360}
                        loading="lazy"
                        className={`absolute inset-0 size-full object-cover ${showing?.name === name ? '' : 'invisible'}`}
                    />
                ))}
                <canvas
                    ref={canvas}
                    width={160}
                    height={90}
                    className={`absolute inset-0 size-full ${showing ? 'invisible' : ''}`}
                />
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgb(0_0_0/0.16)_0_1px,transparent_1px_3px)] shadow-[inset_0_0_24px_rgb(0_0_0/0.55)]"
                />
                {showing && channel !== null && (
                    <span
                        aria-hidden="true"
                        className="absolute top-2 left-2 max-w-[calc(100%-1rem)] truncate bg-black/65 px-1.5 font-mono text-[11.5px] leading-4 text-white lowercase"
                    >
                        ch {channel + 1} · {showing.caption}
                    </span>
                )}
            </button>
        </div>
    );
};

const CONTROLLER =
    'M22 2H78C90 2 97 10 99 22L100 34C101 42 92 46 86 40L76 30H24L14 40C8 46-1 42 0 34L1 22C3 10 10 2 22 2Z';

/** The set, its stand and the shelf below it, in the bookshelf's line style. */
const Set = () => (
    <svg
        viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
        className="absolute inset-0 size-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
    >
        <rect x={BEZEL.left} y={BEZEL.top} width={BEZEL.width} height={BEZEL.height} rx="5" />
        <rect x={SCREEN.left - 1} y={SCREEN.top - 1} width={SCREEN.width + 2} height={SCREEN.height + 2} rx="3" />
        <circle
            cx={BEZEL.left + 16}
            cy={SCREEN.top + SCREEN.height + 11}
            r="2"
            className="fill-primary"
            stroke="none"
        />
        <path d={`M${BEZEL.left + BEZEL.width - 40} ${SCREEN.top + SCREEN.height + 11}h22`} strokeLinecap="round" />

        <path d={`M172 ${BEZEL.top + BEZEL.height}v12M197 ${BEZEL.top + BEZEL.height}v12`} />
        <path d={`M146 ${STAND_TOP}l8-6h61l8 6`} />
        <path d={`M0 ${STAND_TOP}H${SCENE.width}M0 ${STAND_TOP + 6}H${SCENE.width}`} />

        <g transform={`translate(52 ${SHELF - 32})`}>
            <rect width="140" height="32" />
            <path d="M0 8h140M12 18h60" />
            <circle cx="126" cy="20" r="2.5" className="fill-primary" stroke="none" />
        </g>
        <path
            d={`M272 ${SHELF - 41}C272 ${SHELF - 56} 240 ${SHELF - 60} 226 ${SHELF - 46}C214 ${SHELF - 34} 208 ${SHELF - 16} 192 ${SHELF - 16}`}
        />
        <g transform={`translate(222 ${SHELF - 43})`}>
            <path d={CONTROLLER} />
            <path d="M18 17h8M22 13v8M45 12h4M51 12h4" strokeLinecap="round" />
            <circle cx="38" cy="26" r="4.5" />
            <circle cx="62" cy="26" r="4.5" />
            <circle cx="74" cy="13" r="2.4" className="fill-primary" stroke="none" />
            <circle cx="80" cy="17.5" r="2.4" />
            <circle cx="68" cy="17.5" r="2.4" />
            <circle cx="74" cy="22" r="2.4" />
        </g>
        <path d={`M0 ${SHELF}H${SCENE.width}M0 ${SHELF + 6}H${SCENE.width}`} />
    </svg>
);
