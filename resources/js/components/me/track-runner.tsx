import { line, MiniGame, prepare, type Game } from '@/components/me/minigame';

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

const TRACK: Game<Run> = {
    fresh: () => ({ metres: 0, speed: START_SPEED, height: 0, rise: 0, hurdles: [], nextHurdle: 420 }),
    step: (run, seconds, width) => step(run, seconds, width),
    draw: (context, canvas, run) => draw(context, canvas, run),
    act: (run) => {
        if (run.height === 0) run.rise = JUMP;
    },
    score: (run) => Math.floor(run.metres),
};

const metres = (score: number) => `${score} m`;
const tripped = (score: number) => `tripped at ${score} m`;

/** A side-on game on the home straight: Joel runs, hurdles come at him, and a jump clears them. Never starts itself. */
export const TrackRunner = () => (
    <MiniGame
        game={TRACK}
        start="run a lap ▸"
        label="Track runner. Space, up arrow or a tap jumps; escape stops."
        keys={[' ', 'ArrowUp', 'Enter']}
        action="jump"
        format={metres}
        ended={tripped}
    />
);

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
    const { width, height, ink, accent, faint, muted } = prepare(context, canvas);
    const ground = height - GROUND_FROM_BOTTOM;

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
    context.font = '500 12px "Fira Code", monospace';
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
