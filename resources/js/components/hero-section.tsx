import { Cell, Grid, type Placement } from '@/components/grid';

export const HeroSection = (placement: Placement) => {
    return (
        <Grid cols={3} rows={2} {...placement}>
            <Cell
                col={1}
                row={1}
                stroke="t b l"
                surface
                className="flex flex-col items-center justify-between p-3 pb-2"
            >
                <img
                    src="/images/profile-225.webp"
                    alt="joel christensen"
                    width={75}
                    height={75}
                    className="size-[75px] rounded-full border-2 border-border object-cover"
                />
                <h1
                    tabIndex={-1}
                    className="outline-none font-title text-lg leading-tight font-bold text-balance whitespace-nowrap"
                >
                    joel christensen
                </h1>
            </Cell>

            <Cell
                col={2}
                row={1}
                colSpan={2}
                rowSpan={2}
                stroke="t r b"
                surface
                className="flex flex-col justify-between p-3 pt-6 pb-4 pl-4"
            >
                <p className="text-right text-base leading-snug text-pretty">
                    hello, i'm joel christensen,
                    <br />a software engineer. i love to build experiences for the web and work with data, especially
                    around subjects i'm passionate about.
                </p>
                <p className="text-right text-base text-pretty">
                    currently working at <span className="font-title font-bold">dunc'd on</span>
                </p>
            </Cell>

            <Cell col={1} row={2} stroke="r" />
        </Grid>
    );
};
