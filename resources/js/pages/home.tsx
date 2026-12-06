import { usePage } from '@inertiajs/react';
import { useState } from 'react';

import { AboutSection } from '@/components/about-section';
import { FooterSection } from '@/components/footer-section';
import { Grid, Gridlines } from '@/components/grid';
import { HeroSection } from '@/components/hero-section';
import { HeroVisual } from '@/components/hero-visual';
import { MediaSection } from '@/components/media-section';
import { NowPlaying } from '@/components/now-playing';
import { PageNavigation } from '@/components/page-navigation';
import { aboutTrailingRows, type PassionId } from '@/components/passions';
import { Seo } from '@/components/seo';
import { TopRightBlock } from '@/components/top-right-block';
import { WorkSection } from '@/components/work-section';
import type { Job, Review, TopItems } from '@/types';

const SIDE_PROJECTS = [
    { name: 'nba shot viz', href: 'https://github.com/christensenjo/NBA-Shot-Data-Visualizer' },
    { name: 'la clippers', href: 'https://github.com/christensenjo/la-clippers-data-visualization' },
    { name: 'image gallery', href: 'https://github.com/christensenjo/t3gallery' },
    { name: 'golang api', href: 'https://github.com/christensenjo/go-dinner-reservations' },
];

const SOCIAL_LINKS = [
    { href: 'https://github.com/christensenjo', label: '/github' },
    { href: 'https://twitter.com/dataSaysJoel', label: '/twitter' },
    { href: 'https://www.linkedin.com/in/full-stack-joel-christensen/', label: '/linkedin' },
    { href: 'mailto:joelchristensen.dev@gmail.com', label: '/email' },
];

export default function Home() {
    const { appUrl, jobs, reviews, spotify } = usePage<{
        appUrl: string;
        jobs: Job[];
        reviews?: Review[];
        spotify?: TopItems | null;
    }>().props;
    const [openPassion, setOpenPassion] = useState<PassionId | null>(null);
    // An open passion replaces the about section's trailing half-row with its detail cell.
    const aboutGrowth = aboutTrailingRows(openPassion) - 0.5;

    return (
        <>
            <Seo title="" image={`${appUrl}/images/og-image.jpg`} type="website" />
            <div className="relative min-h-dvh text-foreground">
                <div className="absolute inset-0 -z-20 bg-background" />
                <Gridlines
                    rows={34 + aboutGrowth}
                    extendedRows={[1, 7, 8, 15, 16, 22 + aboutGrowth, 23 + aboutGrowth, 32 + aboutGrowth]}
                />

                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
                >
                    Skip to main content
                </a>

                <main id="main-content" className="relative z-10">
                    <div className="centered-column">
                        <Grid cols={3} rows={[0.5, 1, 0.5, 0.5, 1, 1, 1, 1]}>
                            <PageNavigation
                                col={1}
                                row={1}
                                links={[
                                    { href: '#work', label: '{work}' },
                                    { href: '#moreaboutme', label: '{more about me}' },
                                ]}
                            />
                            <TopRightBlock col={3} row={1} rowSpan={2} socialLinks={SOCIAL_LINKS} />
                            <NowPlaying col={2} row={4} colSpan={2} />
                            <HeroSection col={1} row={5} colSpan={3} rowSpan={2} />
                            <HeroVisual col={1} row={7} colSpan={3} rowSpan={2} />
                        </Grid>

                        <div className="h-cell" />

                        <section id="work" className="scroll-mt-16" aria-label="Work">
                            <WorkSection workHistory={jobs} sideProjects={SIDE_PROJECTS} />
                        </section>

                        <div className="h-cell" />

                        <section id="moreaboutme" className="scroll-mt-16" aria-label="More about me">
                            <AboutSection
                                openPassion={openPassion}
                                onOpenPassionChange={setOpenPassion}
                                sideProjects={SIDE_PROJECTS}
                            />
                        </section>

                        <div className="h-cell" />

                        <section id="media" className="scroll-mt-16" aria-label="PLACEHOLDER: media">
                            <MediaSection reviews={reviews} spotify={spotify} />
                        </section>
                    </div>

                    <FooterSection socialLinks={SOCIAL_LINKS} />
                </main>
            </div>
        </>
    );
}
