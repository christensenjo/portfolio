import { Cell, Grid } from '@/components/grid';

const PHOTOS = [
    {
        src: '/images/me/joel.jpg',
        caption: 'Joel',
        alt: 'Joel smiling in a plaid flannel shirt in front of the Utah State Capitol',
        col: 1,
        row: 1,
        colSpan: 1,
        rowSpan: 2,
    },
    {
        src: '/images/me/couple.jpg',
        caption: 'Joel and Emmy',
        alt: 'Joel and Emmy taking a selfie in the stands at a Utah Jazz game',
        col: 2,
        row: 1,
        colSpan: 2,
        rowSpan: 1,
    },
    {
        src: '/images/me/bunnies.jpg',
        caption: 'Daisy & Boo',
        alt: 'Boo, a black rabbit, lounging in the grass in front of Daisy, a white rabbit with brown spots',
        col: 3,
        row: 2,
        colSpan: 1,
        rowSpan: 1,
    },
];

/** "my family": a tall shot of Joel, a wide one with his wife and a square one of the bunnies, scrapbook style. */
export const Photos = () => (
    <Grid cols={3} rows={2}>
        {PHOTOS.map(({ src, caption, alt, ...placement }) => (
            <Cell key={src} {...placement} stroke="t r b l" surface className="relative overflow-hidden">
                <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
                <span className="absolute bottom-1 left-1 bg-background px-1 text-xs">{caption}</span>
            </Cell>
        ))}
    </Grid>
);
