import { Cell } from '@/components/grid';
import { GameTv } from '@/components/me/game-tv';
import { Feed, Hobby, PosterRow, SlashLink, type HobbyPlacement } from '@/components/me/hobby-parts';
import { linkClassName } from '@/components/ui/text-link';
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

/** A TV flicking through Joel's favorites under what he's playing lately, and their covers underneath. */
export const Games = ({ placement, games }: { placement: HobbyPlacement; games?: GameLibrary | null }) => (
    <Hobby
        id="games"
        name="games"
        rows={[3, 1.5]}
        placement={placement}
        link={games && <SlashLink href={games.profile} name="steam" />}
    >
        <Cell col={1} row={2} colSpan={3} stroke="t r b l" surface>
            <GameTv channels={CHANNELS}>{games && <Playing games={games} />}</GameTv>
        </Cell>
        <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface>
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

// Two games, so the lines stay clear of the TV.
const Playing = ({ games }: { games: GameLibrary }) => (
    <div className="absolute inset-x-0 top-0 px-3 pt-2 font-mono text-[11.5px] leading-4 text-muted-foreground">
        <p>{games.recent ? 'recently played' : 'most played'}</p>
        <ul>
            {games.games.slice(0, 2).map((game) => (
                <PlayedGame key={game.id} game={game} />
            ))}
        </ul>
    </div>
);

const PlayedGame = ({ game }: { game: Game }) => (
    <li className="truncate tabular-nums">
        <a href={game.url} target="_blank" rel="noopener noreferrer" className={linkClassName}>
            <span className="font-bold text-foreground">{game.name}</span>
        </a>{' '}
        ·{' '}
        {game.recent_hours !== null
            ? `${game.recent_hours.toLocaleString('en-US')} h lately`
            : `${game.hours.toLocaleString('en-US')} h total`}
    </li>
);
