import { createDialogController, DialogTrigger } from '@ui-sdk/react/dialog';
import { useState, type CSSProperties } from 'react';

import { Cell, type Placement } from '@/components/grid';
import { PhotoCaptions, PhotoLightbox, PhotoPicture, type Photo } from '@/components/me/photo-lightbox';
import { perColumns } from '@/lib/page-columns';

export type PhotoName = 'emmy-and-joel' | 'joel' | 'bunnies';

// A cell has its photo's own proportions, so a caption placed on the photo sits on the same spot at every width and
// enlarged. Only the couple's is trimmed, by a sliver, in the 3 columns of a phone. The page places each one.
const PHOTOS: {
    photo: Photo & { name: PhotoName };
    sizes: string;
    span: Pick<Placement, 'colSpan' | 'rowSpan'>;
    passion?: 'family';
}[] = [
    {
        photo: {
            name: 'emmy-and-joel',
            alt: 'Emmy and Joel taking a selfie in the stands at a Utah Jazz game',
            width: 4,
            height: 3,
            widths: [640, 960, 1280, 1920],
            captions: [{ text: 'Our Family' }],
        },
        sizes: '(min-width: 640px) 492px, 369px',
        span: {
            colSpan: perColumns((cols) => (cols === 3 ? 3 : 4)),
            rowSpan: perColumns((cols) => (cols === 3 ? 2 : 3)),
        },
        passion: 'family',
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
        span: { colSpan: 2, rowSpan: 3 },
    },
    {
        photo: {
            name: 'bunnies',
            alt: 'Boo, a black rabbit, lounging in the grass in front of Daisy, a white rabbit with brown spots',
            width: 1,
            height: 1,
            widths: [640, 960, 1280, 1920],
            captions: [
                { text: 'Boo', left: 40, top: 74 },
                { text: 'Daisy', left: 76, top: 32 },
            ],
        },
        sizes: '369px',
        span: { colSpan: 3, rowSpan: 3 },
    },
];

// Each photo leans its own way when picked up, by 1° to 3°, and the same way on every render.
const tiltOf = (name: string) => {
    let hash = 7;
    for (let index = 0; index < name.length; index++) hash = (hash * 31 + name.charCodeAt(index)) % 9973;
    const degrees = 1 + (hash % 21) / 10;
    return hash % 6 < 3 ? -degrees : degrees;
};

/**
 * "my family", each photo where the page places it. Hovering a photo picks it up: it grows a little, wobbles and
 * settles on its own tilt, painted above its neighbours. A click, tap or key press enlarges it.
 */
export const Photos = ({ placements }: { placements: Record<PhotoName, Pick<Placement, 'col' | 'row'>> }) => {
    const [lightbox] = useState(() => createDialogController<Photo>());

    return (
        <>
            {PHOTOS.map(({ photo, sizes, span, passion }) => (
                <Cell
                    key={photo.name}
                    {...placements[photo.name]}
                    {...span}
                    data-page-part={passion && `passion-${passion}`}
                    stroke="t r b l"
                    surface
                    className="hover:z-10 motion-safe:transition-[z-index] motion-safe:delay-200 motion-safe:hover:delay-0"
                >
                    <div
                        id={passion}
                        tabIndex={passion && -1}
                        className="size-full scroll-mt-16 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                        <DialogTrigger
                            controller={lightbox}
                            payload={photo}
                            data-photo={photo.name}
                            style={{ '--tilt': `${tiltOf(photo.name)}deg` } as CSSProperties}
                            className="relative block size-full cursor-zoom-in overflow-hidden outline-(length:--stroke) outline-transparent hover:scale-105 hover:outline-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-[scale,rotate,outline-color] motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:rotate-(--tilt) motion-safe:hover:animate-photo-wobble"
                        >
                            {/* The family photo opens the page and is its largest paint: fetched first (resources/views/app.html preloads it), the others lazily. */}
                            <PhotoPicture
                                photo={photo}
                                sizes={sizes}
                                loading={passion ? undefined : 'lazy'}
                                fetchPriority={passion && 'high'}
                            />
                            <PhotoCaptions photo={photo} className="text-sm" />
                        </DialogTrigger>
                    </div>
                </Cell>
            ))}
            <PhotoLightbox controller={lightbox} />
        </>
    );
};
