import { Cell } from '@/components/grid';
import { InstallCommand, Label, Placeholder, REGISTRY_URL } from '@/components/system/parts';
import type { Columns } from '@/hooks/use-columns';
import { Badge } from '@/components/ui/badge';

const ITEMS = ['grid', 'badge', 'toggle', 'navigation-menu', 'tooltip', 'hover-hint'];

const THEME_TOKENS = ['--cell', '--stroke', '--gridline', 'data-accent'];

// Items depend on each other as `@joel/...`, so a project needs the namespace before `shadcn add` can resolve them...
const COMPONENTS_JSON = `"registries": {
  "@joel": "${REGISTRY_URL}/{name}.json"
}`;

// On the narrow grid commands wrap, so the item list stacks each name over its command and takes more rows...
const listRows = (cols: Columns) => (cols === 9 ? 2 : cols === 5 ? 3 : 5);

export const registryRows = (cols: Columns) =>
    cols === 9 ? [0.5, 0.5, 1, 1, 1] : [0.5, 0.5, ...Array<number>(2 + listRows(cols) + 1).fill(1)];

export const Registry = ({ cols }: { cols: Columns }) => {
    const wide = cols === 9;
    const jsonRow = wide ? 5 : 5 + listRows(cols);

    return (
        <>
            <Cell
                col={1}
                row={3}
                colSpan={wide ? 4 : cols}
                rowSpan={2}
                stroke="t r b l"
                surface
                className="flex flex-col justify-between px-[18px] py-4"
            >
                <div>
                    <p className="font-title text-[40px] leading-11 font-bold">@joel/theme</p>
                    <p className="mt-1.5 text-sm">
                        <Placeholder>what installing the theme gives you</Placeholder>
                    </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {THEME_TOKENS.map((token) => (
                        <Badge key={token} variant="subtle" className="font-mono text-xs">
                            {token}
                        </Badge>
                    ))}
                </div>
                <InstallCommand item="theme" />
            </Cell>

            <Cell
                col={wide ? 5 : 1}
                row={wide ? 3 : 5}
                colSpan={wide ? 5 : cols}
                rowSpan={listRows(cols)}
                stroke={wide ? 't r b' : 't r b l'}
                surface
                className="px-4 py-2"
            >
                <ul className="flex h-full flex-col justify-around">
                    {ITEMS.map((item) => (
                        <li key={item} className={cols === 3 ? 'flex flex-col' : 'flex items-center gap-3'}>
                            <span className="w-30 shrink-0 font-title font-bold">{item}</span>
                            <InstallCommand item={item} className="flex-1" />
                        </li>
                    ))}
                </ul>
            </Cell>

            <Cell
                col={1}
                row={jsonRow}
                colSpan={wide ? 9 : cols}
                stroke="r b l"
                surface
                className="flex flex-col justify-center gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
                <div className="flex flex-col gap-1">
                    <Label>components.json</Label>
                    <Placeholder className="text-sm">why the @joel namespace is needed</Placeholder>
                </div>
                <pre className="font-mono text-xs leading-[18px] whitespace-pre-wrap">{COMPONENTS_JSON}</pre>
            </Cell>
        </>
    );
};
