import type { LoginCredentials, Session, User } from './types';
import { saveSession, clearSession } from './sessionStore';

type UserRecord = User & { password: string };

const MOCK_USERS: UserRecord[] = [
    {
        id: '1',
        name: 'User 1',
        email: 'user1@example.com',
        password: 'Password1'
    },
    {
        id: '2',
        name: 'User 2',
        email: 'user2@example.com',
        password: 'Password2'
    },
    {
        id: '3',
        name: 'User 3',
        email: 'user3@example.com',
        password: 'Password3'
    }
];

// since our count is in MS, 1 MS * 1000 is 1 second, then 60 seconds to a minute, 60 minutes to an hour, 24 hours to a day
// so our session expires 1 day after the user logs in
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

// this is here so we can see a loading UI, simulating network delay. Can be disabled by setting delay to 0
function fakeDelay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Authenticates against the local demo accounts and stores a one-day session.
 * The delay is intentional so the UI can display its loading state.
 */
export async function login(credentials: LoginCredentials): Promise<Session> {
    await fakeDelay(500);

    const email = credentials.email.trim().toLowerCase();
    const user = MOCK_USERS.find(candidate => candidate.email.toLowerCase() === email);

    // This error specifically does not state if the email or the password was incorrect, just providing a general error message for security reasons
    if (!user || user.password !== credentials.password) {
        throw new Error('Invalid email or password');
    }

    const expiresAt = Date.now() + SESSION_DURATION_MS;
    const { password: _password, ...sessionUser } = user;
    const session: Session = {
        user: sessionUser,
        sessionId: `mock-${crypto.randomUUID()}`,
        expiresAt
    };

    saveSession(session);
    return session;
}

/** Ends the current mock session by removing it from session storage. */
export function logout(): void {
    clearSession();
}