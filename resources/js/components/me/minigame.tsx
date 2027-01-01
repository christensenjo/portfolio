import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { linkClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';

type Phase = 'playing' | 'paused' | 'over';

/** A game's rules: its state from scratch, how it moves on and looks, and what its one action does. */
export type Game<State> = {
    fresh: () => State;
    /** Moves the game on by `seconds`, and says whether it's over. */
    step: (state: State, seconds: number, width: number, height: number) => boolean;
    draw: (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, state: State) => void;
    act: (state: State) => void;
    score: (state: State) => number;
};

type MiniGameProps<State> = {
    game: Game<State>;
    /** The start button's text. */
    start: string;
    /** The stage's accessible name, with its controls. */
    label: string;
    /** The keys that act, besides a tap. */
    keys: string[];
    /** The action, as in "space or tap to jump". */
    action: string;
    format: (score: number) => string;
    /** What ended the last go, as in "tripped at 120 m". */
    ended: (score: number) => string;
};

/**
 * One of /me's little games, behind a start button: it never starts itself, takes keys only while its stage has
 * focus, pauses when focus leaves, stops on escape, and isn't offered under reduced motion. Its stage covers the
 * nearest positioned ancestor.
 */
export const MiniGame = <State,>({ game, start, label, keys, action, format, ended }: MiniGameProps<State>) => {
    const [phase, setPhase] = useState<Phase | null>(null);
    const [best, setBest] = useState(0);
    const [result, setResult] = useState<number | null>(null);
    const startButton = useRef<HTMLButtonElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const scoreText = useRef<HTMLSpanElement>(null);
    const state = useRef<State>(game.fresh());
    const overAt = useRef(0);

    const open = phase !== null;
    useEffect(() => {
        if (open) stage.current?.focus();
    }, [open]);

    // Turning on reduced motion mid-game stops it.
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
            if (phase === 'playing' && game.step(state.current, seconds, element.clientWidth, element.clientHeight)) {
                overAt.current = performance.now();
                const score = game.score(state.current);
                setResult(score);
                setBest((previous) => Math.max(previous, score));
                setPhase('over');
            }
            if (scoreText.current) scoreText.current.textContent = format(game.score(state.current));
            game.draw(context, element, state.current);
            if (phase === 'playing') frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [phase, game, format]);

    const restart = () => {
        state.current = game.fresh();
        setResult(null);
        setPhase('playing');
    };

    const act = () => {
        if (phase === 'playing') game.act(state.current);
        else if (phase === 'paused') setPhase('playing');
        else if (phase === 'over' && performance.now() - overAt.current > 400) restart();
    };

    // Focus leaves first, so the blur's pause is overridden rather than reopening the game.
    const close = () => {
        startButton.current?.focus();
        setPhase(null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
        } else if (keys.includes(event.key) && event.target === stage.current) {
            event.preventDefault();
            if (!event.repeat) act();
        }
    };

    const hint =
        phase === 'playing'
            ? `space or tap to ${action}`
            : phase === 'paused'
              ? 'paused · space or tap to keep going'
              : 'space or tap to go again';

    return (
        <>
            <button
                ref={startButton}
                type="button"
                onClick={restart}
                className={cn(linkClassName, 'mt-1.5 font-mono text-[11.5px] leading-4 motion-reduce:hidden')}
            >
                {start}
            </button>
            {phase && (
                <div
                    ref={stage}
                    tabIndex={0}
                    role="group"
                    aria-roledescription="game"
                    aria-label={label}
                    onKeyDown={onKeyDown}
                    onPointerDown={(event) => {
                        if (event.button === 0) act();
                    }}
                    onBlur={(event) => {
                        if (phase === 'playing' && !event.currentTarget.contains(event.relatedTarget)) {
                            setPhase('paused');
                        }
                    }}
                    className="absolute inset-0 cursor-pointer touch-manipulation bg-background text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                    <canvas ref={canvas} className="absolute inset-0 size-full" />
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-3 pt-2 font-mono text-[11.5px] leading-4">
                        <p className="text-muted-foreground tabular-nums">
                            <span ref={scoreText} className="font-bold text-foreground">
                                {format(0)}
                            </span>
                            {best > 0 && ` · best ${format(best)}`}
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
                        {result !== null && <span className="block font-bold text-foreground">{ended(result)}</span>}
                        {hint}
                    </p>
                </div>
            )}
        </>
    );
};

export const line = (context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
};

/** Sizes the canvas to its box at the screen's density, clears it, and returns the site's colors to draw with. */
export const prepare = (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
    if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    context.lineJoin = 'round';

    const style = getComputedStyle(canvas);
    const ink = style.color;
    return {
        width,
        height,
        ink,
        accent: style.getPropertyValue('--primary').trim() || ink,
        faint: style.getPropertyValue('--gridline').trim() || ink,
        muted: style.getPropertyValue('--muted-foreground').trim() || ink,
    };
};
