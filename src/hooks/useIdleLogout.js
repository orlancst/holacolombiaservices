import { useEffect } from 'react';
import { isSessionIdle, recordActivity } from '../utils/sessionActivity';

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
const WRITE_INTERVAL_MS = 10 * 1000;
const CHECK_INTERVAL_MS = 15 * 1000;

/** Calls onIdle once no tab has seen activity for IDLE_LIMIT_MS. */
export const useIdleLogout = (onIdle) => {
    useEffect(() => {
        let lastWrite = 0;
        let expired = false;

        const checkIdle = () => {
            if (!expired && isSessionIdle()) {
                expired = true;
                onIdle();
            }
            return expired;
        };

        const handleActivity = () => {
            const now = Date.now();
            if (now - lastWrite < WRITE_INTERVAL_MS) return;
            // Timers stop while a computer sleeps, so check before recording:
            // the first mouse move on waking must not revive an old session.
            if (checkIdle()) return;
            lastWrite = now;
            recordActivity();
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') checkIdle();
        };

        const interval = setInterval(checkIdle, CHECK_INTERVAL_MS);
        ACTIVITY_EVENTS.forEach((name) =>
            window.addEventListener(name, handleActivity, { passive: true })
        );
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            clearInterval(interval);
            ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, handleActivity));
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [onIdle]);
};
