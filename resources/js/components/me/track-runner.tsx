import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { linkClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';

type Phase = 'running' | 'paused' | 'tripped';

type Hurdle = { x: number; height: number };

type Run = {
    metres: number;
    speed: number;
    height: number;
    rise: number;
    hurdles: Hurdle[];
    nextHurdle: number;
};

// Canvas units are CSS pixels. A metre is 8 of them, so a lap of the home straight scrolls by in about 13 s.
const PX_PER_METRE = 8;
const START_SPEED = 170;
const TOP_SPEED = 340;
const SPEED_GAIN = 6;
const GRAVITY = 1800;
const JUMP = 520;
const RUNNER_X = 44;
const GROUND_FROM_BOTTOM = 40;

const freshRun = (): Run => ({ metres: 0, speed: START_SPEED, height: 0, rise: 0, hurdles: [], nextHurdle: 420 });

const HINTS: Record<Phase, string> = {
    running: 'space or tap to jump',
    paused: 'paused · space or tap to keep going',
    tripped: 'space or tap to go again',
};

/** A side-on game on the home straight: Joel runs, hurdles come at him, and a jump clears them. Never starts itself. */
export const TrackRunner = () => {
    const [phase, setPhase] = useState<Phase | null>(null);
    const [best, setBest] = useState(0);
    const [result, setResult] = useState<number | null>(null);
    const start = useRef<HTMLButtonElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const distance = useRef<HTMLSpanElement>(null);
    const run = useRef<Run>(freshRun());
    const trippedAt = useRef(0);

    const open = phase !== null;
    useEffect(() => {
        if (open) stage.current?.focus();
    }, [open]);

    // Turning on reduced motion mid-run stops the game.
    useEffect(() => {
        const query = window.matchMedia('(prefers-reduced-motion: reduce)');
        const stop = () => query.matches && setPhase(null);
        query.addEventListener('change', stop);
        return () => query.removeEventListener('change', stop);
    }, []);

    useEffect(() => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        if (!phase || !element || !context) return;

        let frame = 0;
        let last = performance.now();

        const tick = (now: number) => {
            const seconds = Math.min((now - last) / 1000, 1 / 20);
            last = now;
            if (phase === 'running') {
                const trip = step(run.current, seconds, element.clientWidth);
                if (trip) {
                    trippedAt.current = performance.now();
                    const metres = Math.floor(run.current.metres);
                    setResult(metres);
                    setBest((previous) => Math.max(previous, metres));
                    setPhase('tripped');
                }
            }
            if (distance.current) distance.current.textContent = `${Math.floor(run.current.metres)} m`;
            draw(context, element, run.current);
            if (phase === 'running') frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [phase]);

    const act = () => {
        if (phase === 'running') {
            if (run.current.height === 0) run.current.rise = JUMP;
        } else if (phase === 'paused') {
            setPhase('running');
        } else if (phase === 'tripped' && performance.now() - trippedAt.current > 400) {
            run.current = freshRun();
            setResult(null);
            setPhase('running');
        }
    };

    // Focus leaves first, so the blur's pause is overridden rather than reopening the game.
    const close = () => {
        start.current?.focus();
        setPhase(null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
        } else if ([' ', 'ArrowUp', 'Enter'].includes(event.key) && event.target === stage.current) {
            event.preventDefault();
            if (!event.repeat) act();
        }
    };

    return (
        <>
            <button
                ref={start}
                type="button"
                onClick={() => {
                    run.current = freshRun();
                    setResult(null);
                    setPhase('running');
                }}
                className={cn(linkClassName, 'mt-1.5 font-mono text-[11.5px] leading-4 motion-reduce:hidden')}
            >
                run a lap ▸
            </button>
            {phase && (
                <div
                    ref={stage}
                    tabIndex={0}
                    role="group"
                    aria-roledescription="game"
                    aria-label="Track runner. Space, up arrow or a tap jumps; escape stops."
                    onKeyDown={onKeyDown}
                    onPointerDown={(event) => {
                        if (event.button === 0) act();
                    }}
                    onBlur={(event) => {
                        if (phase === 'running' && !event.currentTarget.contains(event.relatedTarget)) {
                            setPhase('paused');
                        }
                    }}
                    className="absolute inset-0 cursor-pointer touch-manipulation bg-background text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                    <canvas ref={canvas} className="absolute inset-0 size-full" />
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-3 pt-2 font-mono text-[11.5px] leading-4">
                        <p className="text-muted-foreground tabular-nums">
                            <span ref={distance} className="font-bold text-foreground">
                                0 m
                            </span>
                            {best > 0 && ` · best ${best} m`}
                        </p>
                        <button
                            type="button"
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={close}
                            className={linkClassName}
                        >
                            stop ✕
                        </button>
                    </div>
                    <p
                        aria-live="polite"
                        className="absolute inset-x-0 top-7 px-3 text-center font-mono text-[11.5px] leading-4 text-muted-foreground"
                    >
                        {result !== null && (
                            <span className="block font-bold text-foreground">tripped at {result} m</span>
                        )}
                        {HINTS[phase]}
                    </p>
                </div>
            )}
        </>
    );
};

/** Moves the run on by `seconds`, and says whether Joel clipped a hurdle. */
const step = (run: Run, seconds: number, width: number) => {
    const moved = run.speed * seconds;
    run.metres += moved / PX_PER_METRE;
    run.speed = Math.min(TOP_SPEED, run.speed + SPEED_GAIN * seconds);

    run.rise -= GRAVITY * seconds;
    run.height = Math.max(0, run.height + run.rise * seconds);
    if (run.height === 0) run.rise = 0;

    for (const hurdle of run.hurdles) hurdle.x -= moved;
    run.hurdles = run.hurdles.filter((hurdle) => hurdle.x > -20);

    run.nextHurdle -= moved;
    if (run.nextHurdle <= 0) {
        run.hurdles.push({ x: width + 10, height: 14 + Math.random() * 8 });
        // At least two jumps' worth of ground between hurdles, so every gap can be cleared.
        run.nextHurdle = Math.max(170, run.speed * (1.1 + Math.random() * 1.2));
    }

    return run.hurdles.some((hurdle) => Math.abs(hurdle.x - RUNNER_X) < 9 && run.height < hurdle.height - 2);
};

const draw = (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, run: Run) => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
    if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);

    const style = getComputedStyle(canvas);
    const ink = style.color;
    const accent = style.getPropertyValue('--primary').trim() || ink;
    const faint = style.getPropertyValue('--gridline').trim() || ink;
    const muted = style.getPropertyValue('--muted-foreground').trim() || ink;
    const ground = height - GROUND_FROM_BOTTOM;

    context.lineCap = 'round';
    context.lineJoin = 'round';

    // The track from the side: lane one in the accent, then the outer lanes.
    context.lineWidth = 1.5;
    context.strokeStyle = ink;
    line(context, 0, ground, width, ground);
    context.lineWidth = 2.5;
    context.strokeStyle = accent;
    line(context, 0, ground + 5, width, ground + 5);
    context.lineWidth = 1;
    context.strokeStyle = faint;
    for (const offset of [12, 20, 30]) line(context, 0, ground + offset, width, ground + offset);

    // A mark every 50 m, and the finish line every lap.
    context.font = '10px "Fira Code", monospace';
    context.fillStyle = muted;
    const firstMark = Math.ceil((run.metres - RUNNER_X / PX_PER_METRE) / 50) * 50;
    for (let mark = firstMark; ; mark += 50) {
        const x = RUNNER_X + (mark - run.metres) * PX_PER_METRE;
        if (x > width + 20) break;
        const lap = mark > 0 && mark % 400 === 0;
        context.strokeStyle = lap ? ink : faint;
        context.lineWidth = lap ? 2 : 1;
        line(context, x, ground, x, ground + (lap ? 30 : 8));
        if (mark > 0)
            context.fillText(lap ? `${mark / 400} lap${mark > 400 ? 's' : ''}` : `${mark % 400}`, x + 3, ground + 26);
    }

    for (const hurdle of run.hurdles) drawHurdle(context, hurdle, ground, ink, accent);
    drawRunner(context, run, ground, ink, accent);
};

const line = (context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
};

const drawHurdle = (
    context: CanvasRenderingContext2D,
    { x, height }: Hurdle,
    ground: number,
    ink: string,
    accent: string,
) => {
    context.lineWidth = 1.5;
    context.strokeStyle = ink;
    line(context, x - 5, ground, x - 5, ground - height);
    line(context, x + 5, ground, x + 5, ground - height);
    line(context, x - 8, ground, x - 2, ground);
    line(context, x + 2, ground, x + 8, ground);
    context.lineWidth = 3;
    context.strokeStyle = accent;
    line(context, x - 6, ground - height, x + 6, ground - height);
};

/** A line figure: head, a torso in the accent, and arms and legs swinging with the distance covered. */
const drawRunner = (context: CanvasRenderingContext2D, run: Run, ground: number, ink: string, accent: string) => {
    const foot = ground - run.height;
    const hip = { x: RUNNER_X, y: foot - 13 };
    const neck = { x: RUNNER_X + 3, y: hip.y - 11 };
    const airborne = run.height > 0;
    const swing = airborne ? 0.9 : Math.sin(run.metres * 1.6) * 0.8;

    context.lineWidth = 2;
    context.strokeStyle = ink;
    for (const side of [1, -1]) {
        const thigh = airborne ? (side === 1 ? 1.1 : -0.5) : swing * side;
        const knee = { x: hip.x + Math.sin(thigh) * 7, y: hip.y + Math.cos(thigh) * 7 };
        const shin = thigh - (airborne ? 1.3 : 0.4 + Math.max(0, -thigh) * 0.9);
        const ankle = { x: knee.x + Math.sin(shin) * 7, y: knee.y + Math.cos(shin) * 7 };
        context.beginPath();
        context.moveTo(hip.x, hip.y);
        context.lineTo(knee.x, knee.y);
        context.lineTo(ankle.x, ankle.y);
        context.stroke();

        const arm = -swing * side * 0.9;
        const elbow = { x: neck.x + Math.sin(arm) * 5, y: neck.y + 2 + Math.cos(arm) * 5 };
        context.beginPath();
        context.moveTo(neck.x, neck.y + 2);
        context.lineTo(elbow.x, elbow.y);
        context.lineTo(elbow.x + 4, elbow.y - 2);
        context.stroke();
    }

    context.lineWidth = 3;
    context.strokeStyle = accent;
    line(context, hip.x, hip.y, neck.x, neck.y);

    context.lineWidth = 2;
    context.strokeStyle = ink;
    context.beginPath();
    context.arc(neck.x + 1.5, neck.y - 5, 3.5, 0, Math.PI * 2);
    context.stroke();
};
