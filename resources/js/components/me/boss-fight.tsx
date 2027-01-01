import { MiniGame, prepare, type Game } from '@/components/me/minigame';

type Move = 'idle' | 'windup' | 'hold' | 'swing' | 'recover';

type Fight = {
    dodges: number;
    clock: number;
    move: Move;
    /** Seconds into the boss's current move, and how long it lasts. */
    t: number;
    length: number;
    /** How long the next raised sword hangs before it falls: 0 unless the boss delays its swing. */
    hold: number;
    /** Seconds into the knight's roll, or null while standing. */
    roll: number | null;
    felled: boolean;
};

const ROLL = 0.5;
// The roll's invincibility: a roll started from about 0.2 s before the swing to 0.08 s into it slips the blow.
const IFRAMES_FROM = 0.05;
const IFRAMES_TO = 0.38;
const SWING = 0.14;
const RECOVER = 0.35;
const GROUND_FROM_BOTTOM = 40;

const invulnerable = (roll: number | null) => roll !== null && roll >= IFRAMES_FROM && roll <= IFRAMES_TO;

const fresh = (): Fight => ({
    dodges: 0,
    clock: 0,
    move: 'idle',
    t: 0,
    length: 1.1,
    hold: 0,
    roll: null,
    felled: false,
});

/** Moves the fight on, and says whether the knight was felled. The boss winds up quicker, and delays more, as he tires of missing. */
const step = (fight: Fight, seconds: number) => {
    fight.clock += seconds;
    fight.t += seconds;
    if (fight.roll !== null) {
        fight.roll += seconds;
        if (fight.roll >= ROLL) fight.roll = null;
    }
    if (fight.t < fight.length) return false;

    fight.t = 0;
    switch (fight.move) {
        case 'idle':
            fight.move = 'windup';
            fight.length = 0.7 - Math.min(0.3, fight.dodges * 0.02) + Math.random() * 0.3;
            fight.hold = Math.random() < Math.min(0.45, 0.1 + fight.dodges * 0.03) ? 0.35 + Math.random() * 0.35 : 0;
            break;
        case 'windup':
            fight.move = fight.hold > 0 ? 'hold' : 'swing';
            fight.length = fight.hold || SWING;
            break;
        case 'hold':
            fight.move = 'swing';
            fight.length = SWING;
            break;
        case 'swing':
            if (!invulnerable(fight.roll)) {
                fight.felled = true;
                fight.t = SWING;
                return true;
            }
            fight.dodges += 1;
            fight.move = 'recover';
            fight.length = RECOVER;
            break;
        case 'recover':
            fight.move = 'idle';
            fight.length = Math.max(0.35, 1 - fight.dodges * 0.04) + Math.random() * 0.5;
            break;
    }
    return false;
};

type Point = [x: number, y: number];

/** What a scene is drawn with, so the canvas and the still drawing share one picture. */
type Mark =
    | { kind: 'path'; points: Point[]; width: number; tone?: 'accent' | 'faint' }
    | { kind: 'circle'; at: Point; r: number; width: number; tone?: 'accent'; fill?: boolean };

const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeIn = (x: number) => x * x;

const arc = (at: Point, r: number, from: number, to: number): Point[] =>
    Array.from({ length: 13 }, (_, index) => {
        const angle = from + ((to - from) * index) / 12;
        return [at[0] + Math.cos(angle) * r, at[1] + Math.sin(angle) * r];
    });

/** The knight on the left, the boss on the right, and the boss's sword at its angle in the current move. */
const scene = (fight: Fight, width: number, height: number): Mark[] => {
    const ground = height - GROUND_FROM_BOTTOM;
    const knight = Math.round(width * 0.28);
    const boss = Math.round(width * 0.72);
    const hand: Point = [boss - 13, ground - 52];
    const target: Point = [knight + 6, ground - 4];
    const reach = Math.hypot(target[0] - hand[0], target[1] - hand[1]);

    // Angles run clockwise from pointing right. The sword rests upright, rises back over the boss's head, and falls
    // forward onto the knight.
    const strike = Math.atan2(target[1] - hand[1], target[0] - hand[0]) - Math.PI * 2;
    const rest = -Math.PI / 2 - 0.45;
    const top = -0.95;
    const progress = Math.min(1, fight.t / fight.length);
    const angle = {
        idle: rest + Math.sin(fight.clock * 2) * 0.03,
        windup: rest + (top - rest) * easeOut(progress),
        hold: top + Math.sin(fight.clock * 45) * 0.015,
        swing: top + (strike - top) * easeIn(progress),
        recover: strike + (rest - strike) * progress,
    }[fight.move];
    const tip: Point = [hand[0] + Math.cos(angle) * reach, hand[1] + Math.sin(angle) * reach];
    const across: Point = [-Math.sin(angle) * 5, Math.cos(angle) * 5];
    const guard: Point = [hand[0] + Math.cos(angle) * 8, hand[1] + Math.sin(angle) * 8];
    const telegraph = fight.move === 'windup' || fight.move === 'hold';

    const marks: Mark[] = [
        {
            kind: 'path',
            points: [
                [0, ground],
                [width, ground],
            ],
            width: 1.5,
        },
        {
            kind: 'path',
            points: [
                [0, ground + 6],
                [width, ground + 6],
            ],
            width: 1,
            tone: 'faint',
        },
        ...Array.from({ length: Math.ceil(width / 16) }, (_, index): Mark => ({
            kind: 'path',
            points: [
                [index * 16 + 8, ground + 6],
                [index * 16 + 8, ground + 14],
            ],
            width: 1,
            tone: 'faint',
        })),

        // The boss: legs, a heavy body, a cape, a horned head, and eyes that light as he winds up.
        {
            kind: 'path',
            points: [
                [boss - 10, ground],
                [boss - 4, ground - 30],
                [boss + 8, ground],
            ],
            width: 2.5,
        },
        {
            kind: 'path',
            points: [
                [boss - 4, ground - 30],
                [boss - 2, ground - 62],
            ],
            width: 5,
        },
        {
            kind: 'path',
            points: [
                [boss + 2, ground - 62],
                [boss + 17, ground - 24],
                [boss + 11, ground - 6],
            ],
            width: 1.5,
        },
        {
            kind: 'path',
            points: [
                [boss - 12, ground - 60],
                [boss + 8, ground - 63],
            ],
            width: 2.5,
        },
        { kind: 'path', points: [[boss - 12, ground - 60], hand], width: 2.5 },
        { kind: 'circle', at: [boss - 3, ground - 70], r: 6, width: 2 },
        {
            kind: 'path',
            points: [
                [boss - 7, ground - 74],
                [boss - 12, ground - 84],
            ],
            width: 2,
        },
        {
            kind: 'path',
            points: [
                [boss + 1, ground - 75],
                [boss + 5, ground - 85],
            ],
            width: 2,
        },
        ...(telegraph
            ? [{ kind: 'circle', at: [boss - 5, ground - 70], r: 1.6, width: 1, tone: 'accent', fill: true } as Mark]
            : []),

        // The sword: a long blade with a crossguard, and a glint at its tip while it's raised.
        { kind: 'path', points: [hand, tip], width: 3 },
        {
            kind: 'path',
            points: [
                [guard[0] - across[0], guard[1] - across[1]],
                [guard[0] + across[0], guard[1] + across[1]],
            ],
            width: 2.5,
        },
        ...(telegraph ? [{ kind: 'circle', at: tip, r: 2.6, width: 1, tone: 'accent', fill: true } as Mark] : []),
    ];

    // Where the blow lands: a burst of dust, and an accent ring round the knight when he slips it.
    const landed = (fight.move === 'recover' && progress < 0.6) || fight.felled;
    if (landed) {
        for (const spread of [-0.9, -0.45, 0, 0.45, 0.9]) {
            const direction = -Math.PI / 2 + spread;
            marks.push({
                kind: 'path',
                points: [
                    [target[0] + Math.cos(direction) * 6, ground + Math.sin(direction) * 6],
                    [target[0] + Math.cos(direction) * 13, ground + Math.sin(direction) * 13],
                ],
                width: 1.5,
                tone: fight.felled ? undefined : 'faint',
            });
        }
    }

    if (fight.felled) {
        marks.push(
            {
                kind: 'path',
                points: [
                    [knight - 16, ground - 2],
                    [knight + 4, ground - 2],
                ],
                width: 3,
                tone: 'accent',
            },
            {
                kind: 'path',
                points: [
                    [knight + 4, ground - 2],
                    [knight + 10, ground - 5],
                    [knight + 16, ground - 2],
                ],
                width: 2,
            },
            { kind: 'circle', at: [knight - 20, ground - 4], r: 3.5, width: 2 },
        );
        return marks;
    }

    if (fight.roll !== null) {
        // Tucked into a ball, tumbling back from the blade.
        const x = knight - Math.sin((fight.roll / ROLL) * Math.PI) * 14;
        const spin = -(fight.roll / ROLL) * Math.PI * 2.5;
        marks.push(
            { kind: 'circle', at: [x, ground - 8], r: 8, width: 2 },
            { kind: 'path', points: arc([x, ground - 8], 4.5, spin, spin + 2.2), width: 3, tone: 'accent' },
        );
    } else {
        // Standing guard, shield up towards the boss.
        marks.push(
            {
                kind: 'path',
                points: [
                    [knight - 5, ground],
                    [knight, ground - 12],
                    [knight + 5, ground],
                ],
                width: 2,
            },
            {
                kind: 'path',
                points: [
                    [knight, ground - 12],
                    [knight + 1, ground - 24],
                ],
                width: 3,
                tone: 'accent',
            },
            { kind: 'circle', at: [knight + 2, ground - 29], r: 3.5, width: 2 },
            {
                kind: 'path',
                points: [
                    [knight + 1, ground - 21],
                    [knight + 7, ground - 18],
                ],
                width: 2,
            },
            {
                kind: 'path',
                points: [
                    [knight + 8, ground - 24],
                    [knight + 8, ground - 12],
                ],
                width: 3.5,
            },
        );
    }
    if (fight.move === 'recover' && progress < 0.6) {
        marks.push({ kind: 'circle', at: [knight, ground - 14], r: 14 + progress * 12, width: 1.5, tone: 'accent' });
    }

    return marks;
};

const draw = (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, fight: Fight) => {
    const { width, height, ink, accent, faint } = prepare(context, canvas);
    const tones = { accent, faint, ink };

    for (const mark of scene(fight, width, height)) {
        const color = tones[mark.tone ?? 'ink'];
        context.lineWidth = mark.width;
        context.strokeStyle = color;
        context.fillStyle = color;
        context.beginPath();
        if (mark.kind === 'path') {
            const [first, ...rest] = mark.points;
            context.moveTo(...first);
            for (const point of rest) context.lineTo(...point);
        } else {
            context.arc(...mark.at, mark.r, 0, Math.PI * 2);
        }
        if (mark.kind === 'circle' && mark.fill) context.fill();
        else context.stroke();
    }
};

const FIGHT: Game<Fight> = {
    fresh,
    step: (fight, seconds) => step(fight, seconds),
    draw,
    act: (fight) => {
        if (fight.roll === null) fight.roll = 0;
    },
    score: (fight) => fight.dodges,
};

const dodges = (count: number) => `${count} ${count === 1 ? 'dodge' : 'dodges'}`;
const felled = (count: number) => `felled after ${dodges(count)}`;

// The still drawing's box, about the games cell's two feed cells, so it matches the game's first frame.
const STILL_WIDTH = 244;
const STILL_HEIGHT = 244;

const TONE_CLASS = { accent: 'text-primary', faint: 'text-gridline' };

/**
 * A boss fight in one button, after the roll through a delayed swing: the boss winds up, sometimes holds the sword
 * high, and a roll timed into the blow slips it. It sits as a still drawing until it's started.
 */
export const BossFight = () => (
    // The start button stays in the flow under the drawing, so the game's stage covers this box and no more.
    <div className="relative flex h-full flex-col items-center justify-end pb-2">
        <svg
            viewBox={`0 0 ${STILL_WIDTH} ${STILL_HEIGHT}`}
            className="pointer-events-none absolute inset-0 size-full"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {scene(fresh(), STILL_WIDTH, STILL_HEIGHT).map((mark, index) =>
                mark.kind === 'path' ? (
                    <polyline
                        key={index}
                        points={mark.points.map((point) => point.join(',')).join(' ')}
                        strokeWidth={mark.width}
                        className={mark.tone && TONE_CLASS[mark.tone]}
                    />
                ) : (
                    <circle
                        key={index}
                        cx={mark.at[0]}
                        cy={mark.at[1]}
                        r={mark.r}
                        strokeWidth={mark.width}
                        fill={mark.fill ? 'currentColor' : undefined}
                        className={mark.tone && TONE_CLASS[mark.tone]}
                    />
                ),
            )}
        </svg>
        <MiniGame
            game={FIGHT}
            start="face the boss ▸"
            label="Boss fight. Space, down arrow or a tap rolls; time it into the swing. Escape stops."
            keys={[' ', 'ArrowDown', 'Enter']}
            action="roll"
            format={dodges}
            ended={felled}
        />
    </div>
);
