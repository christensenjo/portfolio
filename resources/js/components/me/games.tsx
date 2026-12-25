import { Cell } from '@/components/grid';
import { Feed, Hobby, SlashLink, WithFavorites, type HobbyPlacement } from '@/components/me/hobby-parts';
import { linkTitleClassName } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { Game, GameLibrary } from '@/types';

const FAVORITE_GAMES = ['Elden Ring', 'Star Wars: Knights of the Old Republic', 'NBA 2K16', 'Torchlight 2'];

/** What Joel is playing, beside his favorites. */
export const Games = ({ placement, games }: { placement: HobbyPlacement; games?: GameLibrary | null }) => (
    <Hobby id="games" name="games" rows={[2]} placement={placement}>
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <WithFavorites
                favorites={
                    <ol className="flex flex-col gap-1.5">
                        {FAVORITE_GAMES.map((game, index) => (
                            <li key={game} className="flex gap-1.5 text-xs leading-tight">
                                <span className="font-mono text-primary-text tabular-nums">{index + 1}</span>
                                <span className="font-bold">{game}</span>
                            </li>
                        ))}
                    </ol>
                }
            >
                {games ? (
                    <Feed
                        label={games.recent ? 'recently played' : 'most played'}
                        link={<SlashLink href={games.profile} name="steam" />}
                    >
                        <ul className="flex min-h-0 flex-col gap-2">
                            {games.games.map((game) => (
                                <GameItem key={game.id} game={game} />
                            ))}
                        </ul>
                    </Feed>
                ) : (
                    <Dungeon />
                )}
            </WithFavorites>
        </Cell>
    </Hobby>
);

const GameItem = ({ game }: { game: Game }) => (
    <li>
        <a
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <img
                src={game.image}
                alt=""
                width={460}
                height={215}
                loading="lazy"
                className="aspect-460/215 w-20 shrink-0 border-(length:--stroke) border-border bg-muted object-cover"
            />
            <span className="min-w-0 text-sm leading-snug">
                <span className={cn(linkTitleClassName, 'line-clamp-1 font-bold')}>{game.name}</span>
                {game.recent_hours !== null && (
                    <span className="block text-xs text-muted-foreground tabular-nums">
                        {game.recent_hours.toLocaleString('en-US')} h lately
                    </span>
                )}
                <span className="block text-xs text-muted-foreground tabular-nums">
                    {game.hours.toLocaleString('en-US')} h total
                </span>
            </span>
        </a>
    </li>
);

/** A dungeon map on 16px tiles: four rooms and their corridors, with a route from the stairs to the summoning circle. */
const Dungeon = () => (
    <svg viewBox="16 16 336 208" className="size-full" fill="none" stroke="currentColor" aria-hidden="true">
        <defs>
            <pattern id="dungeon-tiles" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M16 0H0V16" className="stroke-gridline" />
            </pattern>
        </defs>
        <path
            d="M32 32H128V64H208V32H336V112H288V144H336V208H208V176H128V208H32V128H64V112H32ZM128 80V112H80V128H128V160H208V144H272V112H208V80Z"
            fill="url(#dungeon-tiles)"
            fillRule="evenodd"
            strokeWidth="2"
            strokeLinejoin="round"
        />
        <g strokeWidth="1.5">
            <path d="M44 140v24M50 140v24M56 140v24M62 140v24M68 140v24" />
            <circle cx="272" cy="72" r="24" />
            <path d="M272 48L292.8 84H251.2Z" className="fill-primary" />
            <path d="M296 168l16 16M312 168l-16 16" strokeWidth="3" />
        </g>
        <path
            d="M72 152V72H240"
            className="stroke-primary motion-safe:animate-march"
            strokeWidth="3"
            strokeDasharray="1 7"
            strokeLinecap="round"
        />
    </svg>
);
