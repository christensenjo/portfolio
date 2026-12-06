import { Cell, Grid } from '@/components/grid';

type WorkItem = {
    name: string;
    role: string;
    href?: string;
};

type SideProject = {
    name: string;
    href: string;
};

type WorkSectionProps = {
    className?: string;
    workHistory: WorkItem[];
    sideProjects: SideProject[];
    showcaseProject?: {
        name: string;
        company: string;
        href?: string;
    };
};

export const WorkSection = ({
    className,
    workHistory,
    sideProjects,
    showcaseProject = {
        name: '/primestats.net',
        company: "dunc'd on",
    },
}: WorkSectionProps) => {
    return (
        <Grid cols={3} rows={[0.5, 0.5, 2.5, 0.5, 1, 1, 1]} className={className}>
            <Cell col={1} row={1} colSpan={3} stroke="t r b l" surface className="flex flex-col justify-center px-3">
                <h2 className="font-title text-xl font-bold text-balance">{'{ work }'}</h2>
            </Cell>

            <Cell col={1} row={3} colSpan={3} stroke="t r b l" surface className="relative">
                <span className="font-title absolute top-2 right-3 text-base font-bold">showcase</span>
                <div className="flex h-full flex-col items-center justify-center gap-4">
                    <p className="text-center text-sm">
                        <span>{showcaseProject.name} for </span>
                        <span className="font-title font-bold">{showcaseProject.company}</span>
                    </p>
                    <a
                        href="https://primestats.net"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block h-fit w-[calc(100%-2rem)] cursor-pointer bg-muted shadow-lg hover:shadow-xl"
                    >
                        <img
                            src="/images/primestats.png"
                            alt="PrimeStats basketball analytics dashboard showing player statistics"
                            width={688}
                            height={440}
                            loading="lazy"
                            className="rounded-lg transition-transform duration-200 ease-in-out group-hover:scale-105"
                        />
                    </a>
                </div>
            </Cell>

            <Cell col={1} row={5} stroke="t l" surface />
            <Cell col={2} row={5} stroke="t r" surface />
            <Cell col={1} row={6} stroke="b l" surface />
            <Cell col={2} row={6} stroke="r" surface />
            <Cell col={2} row={7} stroke="b l" surface />
            <Cell col={3} row={7} stroke="t r b" surface />

            <Cell col={1} row={5} colSpan={2} rowSpan={2} className="p-4">
                <p className="mb-3 text-base">work history</p>
                <ul className="space-y-1.5">
                    {workHistory.map((item) => (
                        <li key={item.name} className="flex items-baseline justify-between gap-2 text-base">
                            {item.href ? (
                                <a
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold transition-colors hover:text-primary"
                                >
                                    {item.name}
                                </a>
                            ) : (
                                <span className="font-bold">{item.name}</span>
                            )}
                            <span className="text-sm">{item.role}</span>
                        </li>
                    ))}
                </ul>
            </Cell>

            <Cell
                col={2}
                row={6}
                colSpan={2}
                rowSpan={2}
                className="relative top-(--cell-half) flex flex-col justify-center p-3 text-right"
            >
                <p className="mb-3 text-base">side projects, etc</p>
                <div className="grid grid-cols-2 grid-rows-2 gap-2" style={{ justifyItems: 'end' }}>
                    {sideProjects.slice(0, 4).map((project) => (
                        <a
                            key={project.name}
                            href={project.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-fit max-w-26 text-base whitespace-nowrap transition-colors hover:text-primary"
                        >
                            /<span className="font-bold">{project.name}</span>
                        </a>
                    ))}
                </div>
            </Cell>
        </Grid>
    );
};
