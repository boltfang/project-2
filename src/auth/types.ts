// Types for authentication-related data structures
export interface User {
    id: string;
    name: string;
    email: string;
}

// Types for login credentials
export interface LoginCredentials {
    email: string;
    password: string;
}

// Types for session information
export interface Session {
    user: User;
    // this would normally be a token but we do not have a server
    sessionId: string;
    // ms since the Unix epoch
    expiresAt: number;
}

export interface AuthContextValue {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    errorMessage: string | null;

    login: (credentials: LoginCredentials) => Promise<void>;
    logout: () => void;
}