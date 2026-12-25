import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '@/lib/utils';

export type Photo = {
    /** The start of its file names in `/images/me`. */
    name: string;
    alt: string;
    width: number;
    height: number;
    /** File widths, smallest first. Each has a WebP, and all but the largest a JPEG. */
    widths: [small: number, medium: number, large: number];
    /** Captions go in the bottom-left corner, or at a point given in percent of the photo. */
    captions: { text: string; left?: number; top?: number }[];
};

/** `hover` follows the pointer and is only visual, `pinned` is a modal dialog, and `closing` is on its way out. */
export type LightboxMode = 'hover' | 'pinned' | 'closing';

const srcSet = ({ name }: Photo, widths: number[], format: 'webp' | 'jpg') =>
    widths.map((width) => `/images/me/${name}-${width}.${format} ${width}w`).join(', ');

export const PhotoPicture = ({ photo, sizes, loading }: { photo: Photo; sizes: string; loading?: 'lazy' }) => {
    const [small, medium] = photo.widths;

    return (
        <picture>
            <source type="image/webp" srcSet={srcSet(photo, photo.widths, 'webp')} sizes={sizes} />
            <img
                src={`/images/me/${photo.name}-${medium}.jpg`}
                srcSet={srcSet(photo, [small, medium], 'jpg')}
                sizes={sizes}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading={loading}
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

type PhotoLightboxProps = {
    photo: Photo;
    mode: LightboxMode;
    /** The photo's button in the grid, which the enlarged photo grows out of and shrinks back into. */
    trigger: HTMLElement;
    onPin: () => void;
    onClose: () => void;
    onClosed: () => void;
};

/**
 * The enlarged photo, over the page so the grid never moves. One `<dialog>` serves both ways in: opened by hovering,
 * it only takes the pointer over the photo itself; pinned, it's shown as a modal, which brings focus trapping.
 */
export const PhotoLightbox = ({ photo, mode, trigger, onPin, onClose, onClosed }: PhotoLightboxProps) => {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);
    const figureRef = useRef<HTMLElement>(null);
    const animations = useRef<Animation[]>([]);
    const wasPinned = useRef(false);
    const pinned = mode === 'pinned';
    const closing = mode === 'closing';
    const ratio = photo.width / photo.height;

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || closing) return;

        // The attribute alone opens it without moving focus, unlike `show()`. A modal can't open while it's set.
        dialog.toggleAttribute('open', !pinned);
        if (pinned) dialog.showModal();
        wasPinned.current = pinned;
    }, [pinned, closing]);

    useLayoutEffect(() => {
        const figure = figureRef.current;
        const backdrop = backdropRef.current;
        if (!figure || !backdrop) return;

        // Turning back halfway starts from wherever the photo is by then.
        const turning = animations.current.length > 0;
        const { transform, opacity } = getComputedStyle(figure);
        const dim = getComputedStyle(backdrop).opacity;
        animations.current.forEach((animation) => animation.cancel());

        const from = trigger.getBoundingClientRect();
        const to = figure.getBoundingClientRect();
        const x = from.left + from.width / 2 - (to.left + to.width / 2);
        const y = from.top + from.height / 2 - (to.top + to.height / 2);
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const small = calm
            ? { transform: 'none', opacity: 0 }
            : { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`, opacity: 1 };
        const large = { transform: 'none', opacity: 1 };

        const timing: KeyframeAnimationOptions = {
            duration: calm ? 120 : closing ? 220 : 320,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
        };
        const growing = figure.animate([turning ? { transform, opacity } : small, closing ? small : large], timing);
        const dimming = backdrop.animate({ opacity: [turning ? dim : '0', closing ? '0' : '1'] }, timing);
        animations.current = [growing, dimming];

        // The grid's copy is already loaded, so it stands in until the larger file is.
        const loaded = trigger.querySelector('img')?.currentSrc;
        if (loaded) figure.style.backgroundImage = `url("${loaded}")`;

        if (closing) {
            growing.onfinish = () => {
                if (wasPinned.current) {
                    dialogRef.current?.close();
                    trigger.focus({ preventScroll: true });
                }
                onClosed();
            };
        }
    }, [closing, trigger, onClosed]);

    useEffect(() => {
        const dialog = dialogRef.current;
        // Escape on a modal: keep it open for the way out.
        const onCancel = (event: Event) => {
            event.preventDefault();
            onClose();
        };
        dialog?.addEventListener('cancel', onCancel);
        return () => dialog?.removeEventListener('cancel', onCancel);
    }, [onClose]);

    const onClick = (event: MouseEvent) => {
        const onPhoto = figureRef.current?.contains(event.target as Node);
        if (mode === 'hover' && onPhoto) onPin();
        if (pinned && !onPhoto) onClose();
    };

    const width = `min(92vw, ${(86 * ratio).toFixed(2)}vh)`;

    return createPortal(
        <dialog
            ref={dialogRef}
            aria-label={photo.captions.map((caption) => caption.text).join(' and ')}
            aria-hidden={mode === 'hover' || undefined}
            onClick={onClick}
            className={cn(
                'fixed inset-0 z-50 m-0 grid size-full max-h-none max-w-none place-items-center overflow-hidden bg-transparent text-foreground backdrop:bg-transparent',
                !pinned && 'pointer-events-none',
            )}
        >
            <div ref={backdropRef} className="absolute inset-0 bg-background/80" />
            <figure
                ref={figureRef}
                data-photo={closing ? undefined : photo.name}
                className={cn(
                    'relative box-content border-(length:--stroke) border-border bg-muted bg-cover bg-center will-change-transform',
                    mode === 'hover' && 'pointer-events-auto cursor-zoom-in',
                )}
                style={{ width, aspectRatio: `${photo.width} / ${photo.height}` }}
            >
                <PhotoPicture photo={photo} sizes={width} />
                <figcaption>
                    <PhotoCaptions photo={photo} className="text-base sm:text-lg" />
                </figcaption>
                {pinned && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center border-b-(length:--stroke) border-l-(length:--stroke) border-border bg-background transition-colors outline-none hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    >
                        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" stroke="currentColor">
                            <path d="M5 5l14 14M19 5L5 19" strokeWidth="2" />
                        </svg>
                    </button>
                )}
            </figure>
        </dialog>,
        document.body,
    );
};
