import { Fragment, type ReactNode } from 'react';

import { FooterSection } from '@/components/footer-section';
import { Grid, Gridlines } from '@/components/grid';
import { AccentCards, accentRows } from '@/components/system/accents';
import { ColorSwatches, colorRows } from '@/components/system/colors';
import { ComponentSpecimens, componentRows } from '@/components/system/component-specimens';
import { GridDemo, gridDemoRows } from '@/components/system/grid-demo';
import { HEADER_ROWS, SystemHeader } from '@/components/system/header';
import { Placeholder } from '@/components/placeholder';
import { SectionHeading } from '@/components/system/parts';
import { Registry, registryRows } from '@/components/system/registry';
import { TypeAndSpacing, typeRows } from '@/components/system/type-and-spacing';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';
import { SOCIAL_LINKS } from '@/lib/social-links';

type Section = {
    id: string;
    /** The heading, also listed in the header's section index. Joel writes these. */
    name: string;
    rows: (cols: Columns) => number[];
    note: ReactNode;
    Content: () => ReactNode;
};

const SECTIONS: Section[] = [
    { id: 'colors', name: 'colors', rows: colorRows, Content: ColorSwatches, note: 'what this section shows' },
    { id: 'accents', name: 'accents', rows: accentRows, Content: AccentCards, note: 'what this section shows' },
    { id: 'type', name: 'type and spacing', rows: typeRows, Content: TypeAndSpacing, note: 'what this section shows' },
    { id: 'grid', name: 'grid', rows: gridDemoRows, Content: GridDemo, note: 'what this section shows' },
    {
        id: 'components',
        name: 'components',
        rows: componentRows,
        Content: ComponentSpecimens,
        note: 'what this section shows',
    },
    { id: 'registry', name: 'registry', rows: registryRows, Content: Registry, note: 'what the registry is' },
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
    return (
        <>
            <div className="relative min-h-dvh overflow-x-clip text-foreground">
                <div className="absolute inset-0 -z-20 bg-background" />
                <Gridlines
                    cols={PAGE_COLUMNS}
                    rows={perColumns((cols) => layout(cols).gridlineRows)}
                    extendedRows={perColumns((cols) => layout(cols).sectionLines)}
                />

                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
                >
                    Skip to main content
                </a>

                <main id="main-content" className="relative z-10">
                    <div className="centered-column [--cols:3] sm:[--cols:5] wide:[--cols:9]">
                        <SystemHeader sections={SECTIONS} />

                        <div data-page-part="content">
                            {SECTIONS.map(({ id, name, rows, note, Content }) => (
                                <Fragment key={id}>
                                    <div className="h-cell" />
                                    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-16">
                                        <Grid cols={PAGE_COLUMNS} rows={perColumns(rows)}>
                                            <SectionHeading
                                                id={`${id}-heading`}
                                                name={<Placeholder>{name}</Placeholder>}
                                                note={<Placeholder>{note}</Placeholder>}
                                            />
                                            <Content />
                                        </Grid>
                                    </section>
                                </Fragment>
                            ))}
                        </div>
                    </div>

                    <FooterSection socialLinks={SOCIAL_LINKS} />
                </main>
            </div>
        </>
    );
}
