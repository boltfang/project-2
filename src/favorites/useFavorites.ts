import { useContext } from 'react';
import { FavoritesContext } from './FavoritesContext';
import type { FavoritesContextValue } from './FavoritesContext';

export function useFavorites(): FavoritesContextValue {
    const context = useContext(FavoritesContext);

    if (!context ){
        throw new Error('useFavorites must be used within a FavoritesProvider');
    }

    return context;
}