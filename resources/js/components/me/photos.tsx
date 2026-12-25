import { createDialogController, DialogTrigger } from '@ui-sdk/react/dialog';
import { useState, type CSSProperties } from 'react';

import { Cell, Grid, type Placement } from '@/components/grid';
import { PhotoCaptions, PhotoLightbox, PhotoPicture, type Photo } from '@/components/me/photo-lightbox';
import { PAGE_COLUMNS, perColumns, type Columns } from '@/lib/page-columns';

// A cell has its photo's own proportions, so a caption placed on the photo sits on the same spot at every width and
// enlarged. Only the couple's is trimmed, by a sliver, in the 3 columns of a phone.
const PHOTOS: { photo: Photo; sizes: string; placement: Placement }[] = [
    {
        photo: {
            name: 'emmy-and-joel',
            alt: 'Emmy and Joel taking a selfie in the stands at a Utah Jazz game',
            width: 4,
            height: 3,
            widths: [640, 1280, 1920],
            captions: [{ text: 'Our Family' }],
        },
        sizes: '(min-width: 640px) 492px, 369px',
        placement: {
            col: 1,
            row: 1,
            colSpan: perColumns((cols) => (cols === 3 ? 3 : 4)),
            rowSpan: perColumns((cols) => (cols === 3 ? 2 : 3)),
        },
    },
    {
        photo: {
            name: 'joel',
            alt: 'Joel smiling in a plaid flannel shirt in front of the Utah State Capitol',
            width: 2,
            height: 3,
            widths: [480, 960, 1440],
            captions: [{ text: 'Joel' }],
        },
        sizes: '246px',
        placement: {
            col: perColumns((cols) => (cols === 9 ? 5 : 1)),
            row: perColumns((cols) => ({ 9: 1, 5: 4, 3: 3 })[cols]),
            colSpan: 2,
            rowSpan: 3,
        },
    },
    {
        photo: {
            name: 'bunnies',
            alt: 'Boo, a black rabbit, lounging in the grass in front of Daisy, a white rabbit with brown spots',
            width: 1,
            height: 1,
            widths: [640, 1280, 1920],
            captions: [
                { text: 'Boo', left: 40, top: 74 },
                { text: 'Daisy', left: 76, top: 32 },
            ],
        },
        sizes: '369px',
        placement: {
            col: perColumns((cols) => ({ 9: 7, 5: 3, 3: 1 })[cols]),
            row: perColumns((cols) => ({ 9: 1, 5: 4, 3: 6 })[cols]),
            colSpan: 3,
            rowSpan: 3,
        },
    },
];

export const photoRows = (cols: Columns) => ({ 9: 3, 5: 6, 3: 8 })[cols];

// Each photo leans its own way when picked up, by 1° to 3°, and the same way on every render.
const tiltOf = (name: string) => {
    let hash = 7;
    for (let index = 0; index < name.length; index++) hash = (hash * 31 + name.charCodeAt(index)) % 9973;
    const degrees = 1 + (hash % 21) / 10;
    return hash % 6 < 3 ? -degrees : degrees;
};

/**
 * "my family". Hovering a photo picks it up: it grows a little, wobbles and settles on its own tilt, painted above its
 * neighbours. A click, tap or key press enlarges it.
 */
export const Photos = () => {
    const [lightbox] = useState(() => createDialogController<Photo>());

    return (
        <Grid cols={PAGE_COLUMNS} rows={perColumns(photoRows)}>
            {PHOTOS.map(({ photo, sizes, placement }) => (
                <Cell
                    key={photo.name}
                    {...placement}
                    stroke="t r b l"
                    surface
                    className="hover:z-10 motion-safe:transition-[z-index] motion-safe:delay-200 motion-safe:hover:delay-0"
                >
                    <DialogTrigger
                        controller={lightbox}
                        payload={photo}
                        data-photo={photo.name}
                        style={{ '--tilt': `${tiltOf(photo.name)}deg` } as CSSProperties}
                        className="relative block size-full cursor-zoom-in overflow-hidden outline-(length:--stroke) outline-transparent hover:scale-105 hover:outline-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-[scale,rotate,outline-color] motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:rotate-(--tilt) motion-safe:hover:animate-photo-wobble"
                    >
                        <PhotoPicture photo={photo} sizes={sizes} loading="lazy" />
                        <PhotoCaptions photo={photo} className="text-sm" />
                    </DialogTrigger>
                </Cell>
            ))}
            <PhotoLightbox controller={lightbox} />
        </Grid>
    );
};
