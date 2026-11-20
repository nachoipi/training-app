// Best-effort screen wake lock for live training. While `active` is true it asks the browser to
// keep the screen on (Screen Wake Lock API) so the session clock and auto-save are not cut by the
// device going to sleep. Used by AthleteMySession; does nothing where the API is missing (older
// browsers, non-HTTPS origins). Some browsers (iOS WebKit) refuse a request that is not tied to a
// tap, so a refused request is retried on the athlete's next touch; the reason is logged to the
// console (e.g. NotAllowedError when iOS Low Power Mode is on).
import { useEffect } from 'react';

export function useWakeLock(active) {
    useEffect(() => {
        if (!active || typeof navigator === 'undefined' || !navigator.wakeLock) return undefined;
        let sentinel = null;
        let cancelled = false;
        let requesting = false; // one request at a time (taps can fire several events)

        async function acquire() {
            if (requesting) return;
            requesting = true;
            try {
                const lock = await navigator.wakeLock.request('screen');
                // The effect may have been cleaned up while the request was pending.
                if (cancelled) { lock.release().catch(() => {}); return; }
                sentinel = lock;
            } catch (err) { console.warn('[wake-lock] refused:', err?.name, err?.message); }
            finally { requesting = false; }
        }
        // The browser releases the lock whenever the tab is hidden, so it must be asked for again
        // when the athlete comes back.
        function onVisible() {
            if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) acquire();
        }

        // Retry from a user gesture while no lock is held (first request refused, or the page was
        // reloaded mid-session with no tap yet).
        function onGesture() {
            if (!sentinel || sentinel.released) acquire();
        }

        acquire();
        document.addEventListener('visibilitychange', onVisible);
        const gestures = ['pointerdown', 'touchend', 'click'];
        gestures.forEach(g => document.addEventListener(g, onGesture, { passive: true }));
        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisible);
            gestures.forEach(g => document.removeEventListener(g, onGesture));
            sentinel?.release().catch(() => {});
        };
    }, [active]);
}
