import { Fragment, type CSSProperties, type ReactNode } from 'react';

import { FooterSection } from '@/components/footer-section';
import { Grid, Gridlines } from '@/components/grid';
import { AccentCards, accentRows } from '@/components/system/accents';
import { ColorSwatches, colorRows } from '@/components/system/colors';
import { ComponentSpecimens, componentRows } from '@/components/system/component-specimens';
import { GridDemo, gridDemoRows } from '@/components/system/grid-demo';
import { HEADER_ROWS, SystemHeader } from '@/components/system/header';
import { Placeholder, SectionHeading } from '@/components/system/parts';
import { Registry, registryRows } from '@/components/system/registry';
import { TypeAndSpacing, typeRows } from '@/components/system/type-and-spacing';
import { SOCIAL_LINKS } from '@/lib/social-links';
import { useColumns, type Columns } from '@/hooks/use-columns';

type Section = {
    id: string;
    name: string;
    /** The short form for the section index and the menu. */
    label: string;
    rows: (cols: Columns) => number[];
    note: ReactNode;
    Content: (props: { cols: Columns }) => ReactNode;
};

const SECTIONS: Section[] = [
    {
        id: 'colors',
        name: '--color-*',
        label: '--color-*',
        rows: colorRows,
        Content: ColorSwatches,
        note: 'what this section shows',
    },
    {
        id: 'accents',
        name: 'data-accent',
        label: 'data-accent',
        rows: accentRows,
        Content: AccentCards,
        note: 'what this section shows',
    },
    {
        id: 'type',
        name: '--font-* --cell',
        label: '--font-* --cell',
        rows: typeRows,
        Content: TypeAndSpacing,
        note: 'what this section shows',
    },
    {
        id: 'grid',
        name: '<Grid> <Cell> <Gridlines>',
        label: '<Grid>',
        rows: gridDemoRows,
        Content: GridDemo,
        note: 'what this section shows',
    },
    {
        id: 'components',
        name: 'ui/*',
        label: 'ui/*',
        rows: componentRows,
        Content: ComponentSpecimens,
        note: 'what this section shows',
    },
    {
        id: 'registry',
        name: '/r/*.json',
        label: '/r/*.json',
        rows: registryRows,
        Content: Registry,
        note: 'what the registry is',
    },
];

const sum = (rows: number[]) => rows.reduce((total, size) => total + size, 0);

// Sections are a cell apart, like the homepage. The page opens with a half-row, so a section starting
// `top` cells down sits on gridline `top + 0.5`, and that line runs the full width of the viewport...
const layout = (cols: Columns) => {
    let top = sum(HEADER_ROWS);
    const sectionLines = SECTIONS.map((section) => {
        top += 1;
        const line = top + 0.5;
        top += sum(section.rows(cols));
        return line;
    });

    return { sectionLines, gridlineRows: top + 1.5 };
};

export default function System() {
    const cols = useColumns();
    const { sectionLines, gridlineRows } = layout(cols);

    return (
        <>
            <div className="relative min-h-dvh overflow-x-clip text-foreground">
                <div className="absolute inset-0 -z-20 bg-background" />
                <Gridlines cols={cols} rows={gridlineRows} extendedRows={sectionLines} />

                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
                >
                    Skip to main content
                </a>

                <main id="main-content" className="relative z-10">
                    <div className="centered-column" style={{ '--cols': cols } as CSSProperties}>
                        <SystemHeader cols={cols} sections={SECTIONS} />

                        {SECTIONS.map(({ id, name, rows, note, Content }) => (
                            <Fragment key={id}>
                                <div className="h-cell" />
                                <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-16">
                                    <Grid cols={cols} rows={rows(cols)}>
                                        <SectionHeading
                                            id={`${id}-heading`}
                                            name={name}
                                            cols={cols}
                                            note={<Placeholder>{note}</Placeholder>}
                                        />
                                        <Content cols={cols} />
                                    </Grid>
                                </section>
                            </Fragment>
                        ))}
                    </div>

                    <FooterSection socialLinks={SOCIAL_LINKS} />
                </main>
            </div>
        </>
    );
}
