import { useContext } from "react";
import { AuthContext } from "./AuthContext";
import type { AuthContextValue } from "./types";

/** Reads auth state and throws when used outside the AuthProvider. */
export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}