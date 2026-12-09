import type {Session} from './types';

const SESSION_KEY = 'project2.session';

// Functions for managing the session in sessionStorage
export function saveSession(session: Session): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

// Check if a session has expired
export function isExpired(session: Session): boolean {
    return Date.now() > session.expiresAt;
}

// TS types are erased at runtime, so we need a runtime check to ensure the data is in the correct format
function isSession(value: unknown): value is Session { // its a lot of conditions, I won't lie
    return typeof value === 'object' && value !== null && 'expiresAt' in value && 'user' in value && typeof value.expiresAt === 'number' && 'expiresAt' in value && typeof value.expiresAt === 'number' && 'user' in value;
}

// Load the session from sessionStorage, returning null if it doesn't exist or has expired
export function loadSession(): Session | null {
    const sessionData = sessionStorage.getItem(SESSION_KEY);
    if (!sessionData) return null;
    try {
        const session: unknown = JSON.parse(sessionData);
        if (!isSession(session)) {
            clearSession();
            return null;
        }
        if (isExpired(session)) {
            clearSession();
            return null;
        }
        return session;
    } catch {
        clearSession();
        return null;
    }
}

export function clearSession(): void {
    sessionStorage.removeItem(SESSION_KEY);
}