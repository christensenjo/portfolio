import { Cell } from '@/components/grid';
import { GameTv } from '@/components/me/game-tv';
import {
    Feed,
    Hobby,
    PosterRow,
    posterLinkClassName,
    SlashLink,
    type HobbyPlacement,
} from '@/components/me/hobby-parts';
import type { Game, GameLibrary } from '@/types';

/** Joel's favorites, in his order, with their Steam store pages and their names on a small screen. */
const FAVORITE_GAMES = [
    { name: 'Elden Ring', caption: 'Elden Ring', image: 'elden-ring', app: 1245620 },
    {
        name: 'Star Wars: Knights of the Old Republic',
        caption: 'Knights of the Old Republic',
        image: 'kotor',
        app: 32370,
    },
    { name: 'NBA 2K16', caption: 'NBA 2K16', image: 'nba-2k16', app: 370240 },
    { name: 'Torchlight 2', caption: 'Torchlight 2', image: 'torchlight-2', app: 200710 },
];

const CHANNELS = FAVORITE_GAMES.map(({ name, caption, image }) => ({
    name,
    caption,
    screen: `/images/games/screens/${image}.jpg`,
}));

/**
 * A TV flicking through Joel's favorites, what he's played on Steam lately, and his favorites' covers. `games` is
 * deferred, and null without Steam's keys or when Steam is down: empty frames hold its cell either way.
 */
export const Games = ({ placement, games }: { placement: HobbyPlacement; games?: GameLibrary | null }) => (
    <Hobby
        id="games"
        name="games"
        rows={[2.5, 1.5, 1.5]}
        placement={placement}
        link={games && <SlashLink href={games.profile} name="steam" />}
    >
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <GameTv channels={CHANNELS} />
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
            <Feed label={games && !games.recent ? 'most played' : 'recently played'}>
                <ul className="grid min-w-0 grid-cols-3 gap-2">
                    {games
                        ? games.games.map((game) => <PlayedGame key={game.id} game={game} />)
                        : [1, 2, 3].map((slot) => (
                              <li
                                  key={slot}
                                  aria-hidden="true"
                                  className={`${frame} border-(length:--stroke) border-dashed border-gridline`}
                              />
                          ))}
                </ul>
            </Feed>
        </Cell>
        <Cell col={1} row={4} colSpan={3} stroke="t r b l" surface>
            <Feed label="favorites">
                <PosterRow
                    posters={FAVORITE_GAMES.map(({ name, image, app }) => ({
                        src: `/images/games/${image}.jpg`,
                        alt: name,
                        href: `https://store.steampowered.com/app/${app}/`,
                    }))}
                />
            </Feed>
        </Cell>
    </Hobby>
);

// Steam's header art, 460 by 215.
const frame = 'block aspect-460/215 w-full';

const formatHours = (hours: number) => `${hours.toLocaleString('en-US')} h`;

const PlayedGame = ({ game }: { game: Game }) => (
    <li className="min-w-0">
        <a href={game.url} target="_blank" rel="noopener noreferrer" className={posterLinkClassName}>
            <img
                src={game.image}
                alt={game.name}
                width={460}
                height={215}
                loading="lazy"
                className={`${frame} bg-muted object-cover`}
            />
        </a>
        <p aria-hidden="true" className="mt-1.5 line-clamp-2 text-sm leading-tight font-bold">
            {game.name}
        </p>
        <p className="mt-0.5 font-mono text-[11.5px] leading-4 text-muted-foreground tabular-nums">
            {game.recent_hours !== null && <span className="block">{formatHours(game.recent_hours)} in 2 wks</span>}
            <span className="block">
                {game.approximate ? `~${game.hours.toLocaleString('en-US')} hrs` : `${formatHours(game.hours)} total`}
            </span>
        </p>
    </li>
);
