const ACTIVITY_STORAGE_KEY = 'hola-colombia-last-activity';

export const IDLE_LIMIT_MS = 30 * 60 * 1000;

/** Records staff activity. Stored in localStorage so every tab shares it. */
export const recordActivity = () => {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, String(Date.now()));
};

export const clearActivity = () => {
    localStorage.removeItem(ACTIVITY_STORAGE_KEY);
};

/** A missing or unreadable timestamp counts as expired. */
export const isSessionIdle = () => {
    const lastActivity = Number(localStorage.getItem(ACTIVITY_STORAGE_KEY));
    return !lastActivity || Date.now() - lastActivity >= IDLE_LIMIT_MS;
};
