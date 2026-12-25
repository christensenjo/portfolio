import { useCallback, useState } from 'react';

import { Cell, Grid, type Placement } from '@/components/grid';
import {
    PhotoCaptions,
    PhotoLightbox,
    PhotoPicture,
    type LightboxMode,
    type Photo,
} from '@/components/me/photo-lightbox';
import { useHoverPreview } from '@/hooks/use-hover-preview';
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
            captions: [{ text: 'Emmy and Joel' }],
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

type Enlarged = { name: string; mode: LightboxMode; trigger: HTMLElement };

const triggerFor = (name: string) => document.querySelector<HTMLElement>(`button[data-photo="${CSS.escape(name)}"]`);

/** "my family", each photo enlarged by hovering it, or by a click or key press, which keeps it open. */
export const Photos = () => {
    const [enlarged, setEnlarged] = useState<Enlarged | null>(null);
    const active = PHOTOS.find(({ photo }) => photo.name === enlarged?.name);

    const enlarge = useCallback((name: string, mode: LightboxMode) => {
        const trigger = triggerFor(name);
        if (trigger) setEnlarged({ name, mode, trigger });
    }, []);
    const preview = useCallback((name: string) => enlarge(name, 'hover'), [enlarge]);
    const shrink = useCallback(() => setEnlarged((current) => current && { ...current, mode: 'closing' }), []);
    const clear = useCallback(() => setEnlarged(null), []);

    useHoverPreview({
        previewed: enlarged?.mode === 'hover' ? enlarged.name : null,
        disabled: enlarged?.mode === 'pinned',
        onPreview: preview,
        onLeave: shrink,
    });

    return (
        <Grid cols={PAGE_COLUMNS} rows={perColumns(photoRows)}>
            {PHOTOS.map(({ photo, sizes, placement }) => (
                <Cell key={photo.name} {...placement} stroke="t r b l" surface>
                    <button
                        type="button"
                        data-photo={photo.name}
                        aria-haspopup="dialog"
                        onClick={() => enlarge(photo.name, 'pinned')}
                        className="relative block size-full cursor-zoom-in overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                        <PhotoPicture photo={photo} sizes={sizes} loading="lazy" />
                        <PhotoCaptions photo={photo} className="text-sm" />
                    </button>
                </Cell>
            ))}
            {active && enlarged && (
                <PhotoLightbox
                    key={enlarged.name}
                    photo={active.photo}
                    mode={enlarged.mode}
                    trigger={enlarged.trigger}
                    onPin={() => enlarge(enlarged.name, 'pinned')}
                    onClose={shrink}
                    onClosed={clear}
                />
            )}
        </Grid>
    );
};
