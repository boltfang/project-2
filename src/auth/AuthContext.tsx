import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type {AuthContextValue, User, LoginCredentials} from "./types";
import * as authService from "./authService";
import { loadSession } from "./sessionStore";

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
    children: ReactNode;
}

/** Provides session-backed authentication state and login/logout actions. */
export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Restore a still-valid session before exposing the app as authenticated.
    useEffect(() => {
        const session = loadSession();
        setUser(session?.user ?? null);
        setLoading(false);
    }, []);

    // login does set loading true, anything that checks it while its running will see it as true. Thats fine, it will indicate there is an action in progress
    // Login function does not re-throw errors, it only sets the error state. Callers can't detect failure by awaiting login, will be in isAuthenticated instead
    const login = async (credentials: LoginCredentials) => {
        setLoading(true);
        setError(null);
        try {
            const session = await authService.login(credentials);
            setUser(session.user);
        } catch (loginError: unknown) {
            setError(loginError instanceof Error ? loginError.message : "Login failed");
        } finally {
            setLoading(false);
        }
    };

    const logout = () => { 
        authService.logout();
        setUser(null);
        setError(null);
    };

    const value: AuthContextValue = { user, isLoading: loading, errorMessage: error, isAuthenticated: !!user, login, logout };
    return (
        <AuthContext.Provider value={ value }>
            {children}
        </AuthContext.Provider>
    );
}