import { Link } from '@inertiajs/react';

import { Cell } from '@/components/grid';
import { Hobby, type HobbyPlacement } from '@/components/me/hobby-parts';
import { linkClassName, linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { JazzGame, JazzGames } from '@/types';

// Fixed to Utah's time zone, so the date doesn't depend on where the page renders.
const TIP_OFF = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Denver',
});

/** Prime Stats, Joel's basketball work, over the Jazz's games when their feed is on and a court when it isn't. */
export const Basketball = ({ placement, jazz }: { placement: HobbyPlacement; jazz?: JazzGames | null }) => (
    <Hobby
        id="basketball"
        name="basketball"
        rows={[1.5, 2]}
        placement={placement}
        link={
            <Link href="/work/duncd-on" className={cn(linkClassName, 'text-base')}>
                /<span className="font-bold">primestats</span>
            </Link>
        }
    >
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <div className="relative h-full overflow-hidden">
                {/* Zoomed in on the two shot charts, which fill a 2:1 frame at the bottom of the screenshot.
                    With motion allowed, it pans slowly up to the game's scoreboard and back. */}
                <img
                    src="/images/primestats.webp"
                    alt="A Prime Stats game page: the scoreboard and both teams' shot charts"
                    width={1878}
                    height={872}
                    loading="lazy"
                    className="absolute bottom-0 left-[-29%] w-[160.5%] max-w-none motion-safe:animate-screenshot-pan"
                />
            </div>
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
            <div className="grid h-full grid-rows-2">
                <div className="flex flex-col justify-center gap-1.5 px-3">
                    {/* From Joel's own write-up in resources/content/work/duncd-on.md. */}
                    <p className="text-sm leading-snug text-pretty">
                        i&apos;d been listening to dunc&apos;d on for going on a decade when i got the chance to build
                        prime stats.
                    </p>
                    <p className="font-mono text-[11.5px] leading-4 text-muted-foreground">lead dev @ dunc&apos;d on</p>
                </div>
                <div className="min-h-0 border-t border-dashed border-gridline">
                    {jazz ? (
                        <ul className="flex h-full flex-col divide-y divide-dashed divide-gridline">
                            {jazz.latest && <JazzRow game={jazz.latest} label={jazz.latest.live ? 'live' : 'final'} />}
                            {jazz.next && <JazzRow game={jazz.next} label="next" />}
                        </ul>
                    ) : (
                        <Court />
                    )}
                </div>
            </div>
        </Cell>
    </Hobby>
);

const JazzRow = ({ game, label }: { game: JazzGame; label: string }) => (
    <li className="min-h-0 flex-1">
        <a
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full items-center gap-3 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
            <span className="w-9 shrink-0 font-mono text-[11.5px] text-muted-foreground">{label}</span>
            <span className={cn(linkTitleClassName, 'min-w-0 flex-1 truncate font-bold')}>
                jazz {game.home ? 'vs' : '@'} {game.opponent.toLowerCase()}
            </span>
            {game.score ? (
                <span className="shrink-0 font-bold tabular-nums">
                    {game.score.jazz}–{game.score.opponent}
                </span>
            ) : (
                <time dateTime={game.date} className="shrink-0 text-xs text-muted-foreground">
                    {TIP_OFF.format(new Date(game.date))}
                </time>
            )}
        </a>
    </li>
);

/** An NBA court to scale, in feet, cropped to the middle of its width. */
const Court = () => (
    <svg
        viewBox="0 0 94 50"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.4"
        aria-hidden="true"
    >
        <circle cx="47" cy="25" r="6" className="fill-primary" />
        <circle cx="47" cy="25" r="2" className="fill-background" />
        <path d="M47 0V50" />
        {['rotate(0)', 'rotate(180 47 25)'].map((transform) => (
            <g key={transform} transform={transform}>
                <path d="M0 17H19V33H0M0 19H19M0 31H19" />
                <path d="M19 19A6 6 0 0 1 19 31" />
                <path d="M19 19A6 6 0 0 0 19 31" strokeDasharray="1.2 1.2" />
                <path d="M0 3H14A23.75 23.75 0 0 1 14 47H0" />
                <path d="M4 22V28M4 21A4 4 0 0 1 4 29" />
                <circle cx="5.25" cy="25" r="0.75" />
            </g>
        ))}
    </svg>
);
