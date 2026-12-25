import { useEffect, useRef } from 'react';

const CAN_HOVER = '(hover: hover) and (pointer: fine)';

/** Long enough that a pointer passing over a photo, or slipping off one, changes nothing. */
const SETTLE_MS = 140;

type HoverPreview = {
    /** The photo shown enlarged by hovering, if any. */
    previewed: string | null;
    disabled: boolean;
    onPreview: (name: string) => void;
    onLeave: () => void;
};

/**
 * Previews the `[data-photo]` under a mouse, and leaves once the pointer is on neither the photo nor its enlarged
 * copy, which carries the same name. It listens to real pointer movement on the page, not to enter and leave events:
 * those also fire when the enlarged copy covers a photo or the page scrolls under a still pointer, and would flicker.
 */
export const useHoverPreview = ({ previewed, disabled, onPreview, onLeave }: HoverPreview) => {
    // After Escape or a closed dialog, the photo that happens to be under the pointer waits until it's left.
    const dismissing = useRef(false);
    const dismissed = useRef<string | null>(null);

    useEffect(() => {
        if (disabled) {
            dismissing.current = true;
            return;
        }

        let timer: number | undefined;
        let pending: string | null = null;

        const cancel = () => {
            window.clearTimeout(timer);
            timer = undefined;
        };

        const settleOn = (name: string | null) => {
            if (name === previewed) {
                cancel();
                return;
            }
            if (timer !== undefined && name === pending) return;

            cancel();
            pending = name;
            timer = window.setTimeout(() => {
                timer = undefined;
                if (name === null) onLeave();
                else onPreview(name);
            }, SETTLE_MS);
        };

        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || !window.matchMedia(CAN_HOVER).matches) return;

            const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-photo]') : null;
            const name = target?.dataset.photo ?? null;
            if (dismissing.current) {
                dismissing.current = false;
                dismissed.current = name;
            }
            if (name !== dismissed.current) dismissed.current = null;
            settleOn(name === dismissed.current ? null : name);
        };

        const leaveNow = () => {
            cancel();
            if (previewed !== null) onLeave();
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || previewed === null) return;
            dismissing.current = true;
            leaveNow();
        };

        const page = document.documentElement;
        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('keydown', onKeyDown);
        page.addEventListener('pointerleave', leaveNow);
        window.addEventListener('scroll', leaveNow, { passive: true });

        return () => {
            cancel();
            document.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener('keydown', onKeyDown);
            page.removeEventListener('pointerleave', leaveNow);
            window.removeEventListener('scroll', leaveNow);
        };
    }, [previewed, disabled, onPreview, onLeave]);
};
