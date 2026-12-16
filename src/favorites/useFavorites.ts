import { useContext } from 'react';
import { FavoritesContext } from './FavoritesContext';
import type { FavoritesContextValue } from './FavoritesContext';

/** Reads favorites state and throws when used outside the FavoritesProvider. */
export function useFavorites(): FavoritesContextValue {
    const context = useContext(FavoritesContext);

    if (!context ){
        throw new Error('useFavorites must be used within a FavoritesProvider');
    }

    return context;
}