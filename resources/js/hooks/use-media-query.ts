import { useCallback, useSyncExternalStore } from 'react';

/** Whether `query` matches the viewport. The server can't know, so it renders `serverValue` until hydration. */
export const useMediaQuery = (query: string, serverValue = false) => {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const list = window.matchMedia(query);
            list.addEventListener('change', onChange);
            return () => list.removeEventListener('change', onChange);
        },
        [query],
    );

    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => serverValue,
    );
};
