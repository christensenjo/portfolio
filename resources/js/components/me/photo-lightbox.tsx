import {
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogTitle,
    type DialogController,
} from '@ui-sdk/react/dialog';
import { useRef } from 'react';

import { cn } from '@/lib/utils';

export type Photo = {
    /** The start of its file names in `/images/me`. */
    name: string;
    alt: string;
    width: number;
    height: number;
    /** File widths, smallest first. Each has an AVIF and a WebP, and all but the largest a JPEG. */
    widths: number[];
    /** Captions go in the bottom-left corner, or at a point given in percent of the photo. */
    captions: { text: string; left?: number; top?: number }[];
};

const srcSet = ({ name }: Photo, widths: number[], format: 'avif' | 'webp' | 'jpg') =>
    widths.map((width) => `/images/me/${name}-${width}.${format} ${width}w`).join(', ');

export const PhotoPicture = ({
    photo,
    sizes,
    loading,
    fetchPriority,
}: {
    photo: Photo;
    sizes: string;
    loading?: 'lazy';
    fetchPriority?: 'high';
}) => {
    const jpegs = photo.widths.slice(0, -1);

    return (
        <picture>
            <source type="image/avif" srcSet={srcSet(photo, photo.widths, 'avif')} sizes={sizes} />
            <source type="image/webp" srcSet={srcSet(photo, photo.widths, 'webp')} sizes={sizes} />
            <img
                src={`/images/me/${photo.name}-${jpegs.at(-1)}.jpg`}
                srcSet={srcSet(photo, jpegs, 'jpg')}
                sizes={sizes}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading={loading}
                fetchPriority={fetchPriority}
                className="size-full object-cover"
            />
        </picture>
    );
};

export const PhotoCaptions = ({ photo, className }: { photo: Photo; className?: string }) =>
    photo.captions.map(({ text, left, top }) => (
        <span
            key={text}
            className={cn('absolute bg-background px-1.5 py-0.5 leading-none', className)}
            style={
                left === undefined || top === undefined ? { left: 6, bottom: 6 } : { left: `${left}%`, top: `${top}%` }
            }
        >
            {text}
        </span>
    ));

const photoButton = (name: string) => document.querySelector<HTMLElement>(`button[data-photo="${CSS.escape(name)}"]`);

const captionText = (photo: Photo) => photo.captions.map((caption) => caption.text).join(' and ');

// The enlarged photo grows out of its button in the grid and shrinks back into it: the starting and ending styles
// move it onto the button's spot. Its layout box is centred in the viewport, so it's measured without the transform.
const startFrom = (frame: HTMLElement, photo: Photo) => {
    const button = photoButton(photo.name);
    if (!button) return;

    const from = button.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    frame.style.setProperty('--from-x', `${from.left + from.width / 2 - clientWidth / 2}px`);
    frame.style.setProperty('--from-y', `${from.top + from.height / 2 - clientHeight / 2}px`);
    frame.style.setProperty('--from-scale', `${from.width / frame.offsetWidth}`);

    // The grid's copy is already loaded, so it stands in until the larger file is.
    const loaded = button.querySelector('img')?.currentSrc;
    if (loaded) frame.style.backgroundImage = `url("${loaded}")`;
};

const sizeOf = (photo: Photo) => {
    const width = `min(92vw, ${((86 * photo.width) / photo.height).toFixed(2)}vh)`;
    return { width, height: `calc(${width} * ${photo.height} / ${photo.width})` };
};

/** The enlarged photo, over the page so the grid never moves. Each photo's button opens it through `controller`. */
export const PhotoLightbox = ({ controller }: { controller: DialogController<Photo> }) => {
    const frame = useRef<HTMLDivElement | null>(null);

    return (
        <Dialog
            controller={controller}
            onOpenChange={(open) => {
                const photo = controller.getPayload();
                if (!open && frame.current && photo) startFrom(frame.current, photo);
            }}
        >
            <DialogBackdrop className="fixed inset-0 z-50 bg-background/80 transition-opacity duration-320 ease-[cubic-bezier(0.16,1,0.3,1)] data-ending-style:opacity-0 data-ending-style:duration-220 data-starting-style:opacity-0 motion-reduce:duration-120 motion-reduce:data-ending-style:duration-120" />
            <DialogContent<Photo>
                ref={(element: HTMLDivElement | null) => {
                    frame.current = element;
                    const photo = controller.getPayload();
                    if (element && photo) startFrom(element, photo);
                }}
                style={({ payload }) => (payload ? sizeOf(payload) : {})}
                className={cn(
                    'fixed inset-0 z-50 m-auto box-content border-(length:--stroke) border-border bg-muted bg-cover bg-center text-foreground outline-none',
                    'transition-[translate,scale,opacity] duration-320 ease-[cubic-bezier(0.16,1,0.3,1)] data-ending-style:duration-220',
                    'motion-safe:data-starting-style:[translate:var(--from-x)_var(--from-y)] motion-safe:data-starting-style:[scale:var(--from-scale)]',
                    'motion-safe:data-ending-style:[translate:var(--from-x)_var(--from-y)] motion-safe:data-ending-style:[scale:var(--from-scale)]',
                    'motion-reduce:duration-120 motion-reduce:data-ending-style:duration-120 motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0',
                )}
            >
                {({ payload: photo }) =>
                    photo && (
                        <figure className="size-full">
                            <DialogTitle className="sr-only">{captionText(photo)}</DialogTitle>
                            <PhotoPicture photo={photo} sizes={sizeOf(photo).width} />
                            <figcaption>
                                <PhotoCaptions photo={photo} className="text-base sm:text-lg" />
                            </figcaption>
                            <DialogClose
                                aria-label="Close"
                                className="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center border-b-(length:--stroke) border-l-(length:--stroke) border-border bg-background transition-colors outline-none hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                            >
                                <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" stroke="currentColor">
                                    <path d="M5 5l14 14M19 5L5 19" strokeWidth="2" />
                                </svg>
                            </DialogClose>
                        </figure>
                    )
                }
            </DialogContent>
        </Dialog>
    );
};
