import { Cell } from '@/components/grid';
import { Hobby, type HobbyPlacement } from '@/components/me/hobby-parts';
import { TrackRunner } from '@/components/me/track-runner';
import { useMediaQuery } from '@/hooks/use-media-query';

const LAP_METRES = 400;

/** Joel's own times, where he has one: modest ones, so they're said quietly. */
const DISTANCES = [
    { name: 'mile', metres: 1609.344, best: '5:29', note: 'my best' },
    { name: '5k', metres: 5000 },
    { name: 'half marathon', metres: 21_097.5, best: '1:49', note: 'my best of two' },
    { name: 'marathon', metres: 42_195 },
];

/** Race distances in laps of a track, his times at two of them, and a game of running the home straight. */
export const Running = ({ placement }: { placement: HobbyPlacement }) => (
    <Hobby id="running" name="running" rows={[1.5, 2]} placement={placement}>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <div className="relative h-full">
                <Track />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <p className="flex flex-col">
                        <span className="text-3xl leading-tight tracking-tight font-bold tabular-nums">
                            {LAP_METRES} m
                        </span>
                        <span className="mt-1 font-mono text-[11.5px] leading-4 text-muted-foreground">one lap</span>
                    </p>
                    <TrackRunner />
                </div>
            </div>
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
            <ul className="grid h-full grid-rows-4 divide-y divide-dashed divide-gridline">
                {DISTANCES.map(({ name, metres, best, note }) => (
                    <li key={name} className="flex items-center justify-between gap-3 px-3 text-sm">
                        <span className="font-bold">{name}</span>
                        <span className="text-right tabular-nums">
                            <span className="block text-muted-foreground">{(metres / LAP_METRES).toFixed(1)} laps</span>
                            {best && (
                                <span className="block font-mono text-[11.5px] leading-4 text-muted-foreground">
                                    <span className="text-foreground">{best}</span> · {note}
                                </span>
                            )}
                        </span>
                    </li>
                ))}
            </ul>
        </Cell>
    </Hobby>
);

// Half the length of a straight, and the radius of the inside line around the bends.
const HALF_STRAIGHT = 42.195;
const INSIDE_RADIUS = 36.5;
/** Twice a real lane's width, so the lines stay apart at this size. */
const LANE_WIDTH = 2.44;
const LANE_LINES = [0, 1, 2, 3, 4, 5, 6];

const oval = (radius: number) => ({
    x: -HALF_STRAIGHT - radius,
    y: -radius,
    width: (HALF_STRAIGHT + radius) * 2,
    height: radius * 2,
    rx: radius,
});

const LANE_ONE = INSIDE_RADIUS + LANE_WIDTH / 2;

// Lane one from the finish line, anticlockwise like a race: up the right bend, back along the top, and home.
const LAP = `M${HALF_STRAIGHT} ${LANE_ONE}A${LANE_ONE} ${LANE_ONE} 0 0 0 ${HALF_STRAIGHT} ${-LANE_ONE}H${-HALF_STRAIGHT}A${LANE_ONE} ${LANE_ONE} 0 0 0 ${-HALF_STRAIGHT} ${LANE_ONE}Z`;

/**
 * A 400 m track in metres, with lane one in the accent and the finish line at the end of the home straight. A runner
 * jogs lane one, or waits on the line under reduced motion.
 */
const Track = () => {
    const moving = useMediaQuery('(prefers-reduced-motion: no-preference)');

    return (
        <svg viewBox="-100 -56 200 112" className="size-full" fill="none" stroke="currentColor" aria-hidden="true">
            <rect {...oval(LANE_ONE)} className="stroke-primary" strokeWidth={LANE_WIDTH} />
            {LANE_LINES.map((lane) => (
                <rect
                    key={lane}
                    {...oval(INSIDE_RADIUS + lane * LANE_WIDTH)}
                    strokeWidth={lane === 0 || lane === LANE_LINES.length - 1 ? 1 : 0.4}
                />
            ))}
            <path d={`M${HALF_STRAIGHT} ${INSIDE_RADIUS}v${LANE_WIDTH * (LANE_LINES.length - 1)}`} strokeWidth="1.6" />
            {moving ? (
                <circle r="2.2" className="fill-foreground" stroke="none">
                    <animateMotion dur="40s" repeatCount="indefinite" path={LAP} />
                </circle>
            ) : (
                <circle cx={HALF_STRAIGHT - 3} cy={LANE_ONE} r="2.2" className="fill-foreground" stroke="none" />
            )}
        </svg>
    );
};
