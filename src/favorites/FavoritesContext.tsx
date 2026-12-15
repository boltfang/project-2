import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {useAuth } from "../auth/useAuth";
import {
    addIsbn,
    loadFavorites,
    normalizeIsbn,
    removeIsbn,
    saveFavorites
 } from "./favoritesStore";

export interface FavoritesContextValue {
    favorites: string[];
    isFavorite: (isbn: string) => boolean;
    addFavorite: (isbn: string) => void;
    removeFavorite: (isbn: string) => void;
    toggleFavorite: (isbn: string) => void;
}

export const FavoritesContext = createContext<FavoritesContextValue | null>(null);
interface FavoritesProviderProps {
    children: ReactNode;
}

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

    const isFavorite = (isbn: string) => favorites.includes(normalizeIsbn(isbn));

    const toggleFavorite = (isbn: string) => {
        if (isFavorite(isbn)) {
            removeFavorite(isbn);
        } else {
            addFavorite(isbn);
        }
    };

    const addFavorite = (isbn: string) => {
        if (!user) return;
        const normalizedIsbn = normalizeIsbn(isbn);
        const newFavorites = addIsbn(favorites, normalizedIsbn);
        setFavorites(newFavorites);
        saveFavorites(user.id, newFavorites);
    };

    const removeFavorite = (isbn: string) => {
        if (!user) return;
        const normalizedIsbn = normalizeIsbn(isbn);
        const newFavorites = removeIsbn(favorites, normalizedIsbn);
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