import { Grid } from '@/components/grid';
import { Basketball } from '@/components/me/basketball';
import { Fantasy } from '@/components/me/fantasy';
import { HOBBY_ROWS } from '@/components/me/hobby-parts';
import { Running } from '@/components/me/running';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';
import type { GameLibrary, JazzGames, Running as RunningData, Shelf } from '@/types';

/** Every feed is deferred, so it's undefined at first, and null when its service is off or can't be reached. */
export type HobbyFeeds = {
    jazz?: JazzGames | null;
    running?: RunningData | null;
    books?: Shelf | null;
    games?: GameLibrary | null;
};

export const hobbyRows = (cols: Columns) => (cols === 9 ? HOBBY_ROWS : HOBBY_ROWS * 3);

/** Side by side across 9 columns, zigzagging down 5, and stacked in 3. */
const placement = (index: number) => ({
    col: perColumns((cols) => ({ 9: 1 + index * 3, 5: index % 2 === 0 ? 1 : 3, 3: 1 })[cols]),
    row: perColumns((cols) => (cols === 9 ? 1 : 1 + index * HOBBY_ROWS)),
});

export const Hobbies = ({ jazz, running, books, games }: HobbyFeeds) => (
    <Grid cols={PAGE_COLUMNS} rows={perColumns(hobbyRows)}>
        <Basketball placement={placement(0)} jazz={jazz} />
        <Running placement={placement(1)} running={running} />
        <Fantasy placement={placement(2)} books={books} games={games} />
    </Grid>
);
