import { Cell } from '@/components/grid';
import { Hobby, SlashLink, type HobbyPlacement } from '@/components/me/hobby-parts';
import { linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { Run, Running as RunningData } from '@/types';

const LAP_METRES = 400;

const DISTANCES = [
    { name: '5k', metres: 5000 },
    { name: '10k', metres: 10_000 },
    { name: 'half marathon', metres: 21_097.5 },
    { name: 'marathon', metres: 42_195 },
];

/** Joel's latest runs, under a track around the year's miles. Without Strava, it's race distances in laps of it. */
export const Running = ({ placement, running }: { placement: HobbyPlacement; running?: RunningData | null }) => (
    <Hobby
        id="running"
        placement={placement}
        link={running?.profile && <SlashLink href={running.profile} name="strava" />}
    >
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <div className="relative h-full">
                <Track />
                <p className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl leading-tight tracking-tight font-bold tabular-nums">
                        {running?.year ? `${running.year.miles.toLocaleString('en-US')} mi` : `${LAP_METRES} m`}
                    </span>
                    <span className="mt-1 font-mono text-[11.5px] leading-4 text-muted-foreground">
                        {running?.year ? `${running.year.runs} runs this year` : 'one lap'}
                    </span>
                </p>
            </div>
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
            <ul className="grid h-full grid-rows-4 divide-y divide-dashed divide-gridline">
                {running && running.runs.length > 0
                    ? running.runs.map((run) => <RunRow key={run.url} run={run} />)
                    : DISTANCES.map(({ name, metres }) => (
                          <li key={name} className="flex items-center justify-between px-3 text-sm">
                              <span className="font-bold">{name}</span>
                              <span className="text-muted-foreground tabular-nums">
                                  {(metres / LAP_METRES).toFixed(1)} laps
                              </span>
                          </li>
                      ))}
            </ul>
        </Cell>
    </Hobby>
);

const RunRow = ({ run }: { run: Run }) => (
    <li className="min-h-0">
        <a
            href={run.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full items-center justify-between gap-3 px-3 text-sm leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
            <span className="min-w-0">
                <span className={cn(linkTitleClassName, 'block truncate font-bold')}>{run.name}</span>
                <time dateTime={run.started} className="block text-xs text-muted-foreground">
                    {run.date}
                </time>
            </span>
            <span className="shrink-0 text-right tabular-nums">
                <span className="block font-bold">{run.miles} mi</span>
                <span className="block text-xs text-muted-foreground">
                    {run.time} · {run.pace}/mi
                </span>
            </span>
        </a>
    </li>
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

/** A 400 m track in metres, with lane one in the accent and the finish line at the end of the home straight. */
const Track = () => (
    <svg viewBox="-100 -56 200 112" className="size-full" fill="none" stroke="currentColor" aria-hidden="true">
        <rect {...oval(INSIDE_RADIUS + LANE_WIDTH / 2)} className="stroke-primary" strokeWidth={LANE_WIDTH} />
        {LANE_LINES.map((lane) => (
            <rect
                key={lane}
                {...oval(INSIDE_RADIUS + lane * LANE_WIDTH)}
                strokeWidth={lane === 0 || lane === LANE_LINES.length - 1 ? 1 : 0.4}
            />
        ))}
        <path d={`M${HALF_STRAIGHT} ${INSIDE_RADIUS}v${LANE_WIDTH * (LANE_LINES.length - 1)}`} strokeWidth="1.6" />
    </svg>
);
