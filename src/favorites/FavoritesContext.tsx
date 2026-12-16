import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {useAuth } from "../auth/useAuth";
import {
    addSlug,
    loadFavorites,
    normalizeSlug,
    removeSlug,
    saveFavorites
 } from "./favoritesStore";

export interface FavoritesContextValue {
    favorites: string[];
    isFavorite: (slug: string) => boolean;
    addFavorite: (slug: string) => void;
    removeFavorite: (slug: string) => void;
    toggleFavorite: (slug: string) => void;
}

export const FavoritesContext = createContext<FavoritesContextValue | null>(null);
interface FavoritesProviderProps {
    children: ReactNode;
}

/** Loads and exposes the signed-in user's favorites to the component tree. */
export function FavoritesProvider({ children }: FavoritesProviderProps) {
    const { user } = useAuth();
    const [favorites, setFavorites] = useState<string[]>([]);

    // objects are saved outside of the use effect to avoid duplicates or accidental re-renders
    useEffect(() => {
        if (user) {
            const loadedFavorites = loadFavorites(user.id);
            setFavorites(loadedFavorites);
        }
        else{
            setFavorites([]);
        }
    }, [user]);

    const isFavorite = (slug: string) => favorites.includes(normalizeSlug(slug));

    const toggleFavorite = (slug: string) => {
        if (isFavorite(slug)) {
            removeFavorite(slug);
        } else {
            addFavorite(slug);
        }
    };

    const addFavorite = (slug: string) => {
        if (!user) return;
        const normalizedSlug = normalizeSlug(slug);
        const newFavorites = addSlug(favorites, normalizedSlug);
        setFavorites(newFavorites);
        saveFavorites(user.id, newFavorites);
    };

    const removeFavorite = (slug: string) => {
        if (!user) return;
        const normalizedSlug = normalizeSlug(slug);
        const newFavorites = removeSlug(favorites, normalizedSlug);
        setFavorites(newFavorites);
        saveFavorites(user.id, newFavorites);
    }

    return (
        <FavoritesContext.Provider
            value={{
                favorites,
                isFavorite,
                addFavorite,
                removeFavorite,
                toggleFavorite
            }}
        >
            {children}
        </FavoritesContext.Provider>
    );
}