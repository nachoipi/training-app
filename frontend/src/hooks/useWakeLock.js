// Best-effort screen wake lock for live training. While `active` is true it asks the browser to
// keep the screen on (Screen Wake Lock API) so the session clock and auto-save are not cut by the
// device going to sleep. Used by AthleteMySession; does nothing where the API is missing (older
// browsers, non-HTTPS origins). iOS WebKit may refuse, or (suspected, after a page reload) grant
// without honouring, a request that is not tied to a tap, so the athlete's first tap always asks
// for a fresh lock and later taps retry while none is held. Grants and refusals are logged to the
// console (e.g. NotAllowedError when iOS Low Power Mode is on).
import { useEffect } from 'react';

export function useWakeLock(active) {
    useEffect(() => {
        if (!active || typeof navigator === 'undefined' || !navigator.wakeLock) return undefined;
        let sentinel = null;
        let cancelled = false;
        let requesting = false; // one request at a time (taps can fire several events)
        let tapped = false; // whether a lock has been requested from a tap yet

        async function acquire() {
            if (requesting) return;
            requesting = true;
            try {
                const lock = await navigator.wakeLock.request('screen');
                // The effect may have been cleaned up while the request was pending.
                if (cancelled) { lock.release().catch(() => {}); return; }
                // Release the previous lock only once the new one is held, so there is no gap.
                const previous = sentinel;
                sentinel = lock;
                previous?.release().catch(() => {});
                console.info('[wake-lock] acquired');
            } catch (err) { console.warn('[wake-lock] refused:', err?.name, err?.message); }
            finally { requesting = false; }
        }
        // The browser releases the lock whenever the tab is hidden, so it must be asked for again
        // when the athlete comes back.
        function onVisible() {
            if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) acquire();
        }

        // The first tap requests a fresh lock even if one looks held (it may have been asked for
        // without a tap, e.g. right after a reload); after that only retry while none is held.
        function onGesture() {
            if (requesting) return;
            if (!tapped || !sentinel || sentinel.released) {
                tapped = true;
                acquire();
            }
        }

        acquire();
        document.addEventListener('visibilitychange', onVisible);
        // Only events that count as a user activation on touch screens (`pointerdown` does not).
        const gestures = ['touchend', 'click'];
        gestures.forEach(g => document.addEventListener(g, onGesture, { passive: true }));
        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisible);
            gestures.forEach(g => document.removeEventListener(g, onGesture));
            sentinel?.release().catch(() => {});
        };
    }, [active]);
}
