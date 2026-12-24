import { Cell, Grid } from '@/components/grid';
import { Placeholder } from '@/components/placeholder';

// Stand-ins from Unsplash until Joel adds his own (sources in the PR that added them).
const PHOTOS = [
    { src: '/images/me/joel.jpg', alt: 'PLACEHOLDER: Joel', col: 1, row: 1, colSpan: 1, rowSpan: 2 },
    { src: '/images/me/couple.jpg', alt: 'PLACEHOLDER: Joel and his wife', col: 2, row: 1, colSpan: 2, rowSpan: 1 },
    { src: '/images/me/bunnies.jpg', alt: 'PLACEHOLDER: the bunnies', col: 3, row: 2, colSpan: 1, rowSpan: 1 },
];

/** "my family": a tall shot of Joel, a wide one with his wife and a square one of the bunnies, scrapbook style. */
export const Photos = () => (
    <Grid cols={3} rows={2}>
        {PHOTOS.map(({ src, alt, ...placement }) => (
            <Cell key={src} {...placement} stroke="t r b l" surface className="relative overflow-hidden">
                <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
                <Placeholder className="absolute bottom-1 left-1 bg-background px-1 text-xs not-italic">
                    photo
                </Placeholder>
            </Cell>
        ))}
    </Grid>
);
