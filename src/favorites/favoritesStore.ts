const FAVORITES_KEY_PREFIX = "project2.favorites.";

function favoritesKey(userId: string): string {
    return `${FAVORITES_KEY_PREFIX}${userId}`;
}

// cleans the ISBN by removing hyphens + spaces
export function normalizeIsbn(isbn: string): string {
    return isbn.replace(/[-\s]/g, '');
}

// typeguard to check if set of favorites is an array of strings
function isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(item => typeof item === 'string');
}

// this will always return a string of arrays, even if there are no favorites. 
// this will let our UI component still look at it as a "normal" object, without having to include handling for null or undefined
export function loadFavorites(userId: string): string[] {
    const key = favoritesKey(userId);
    
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const favoritesData: unknown = JSON.parse(raw);
        // if the data is not an array of strings, return an empty array instead of throwing an error
        return isStringArray(favoritesData) ? favoritesData : [];
    } catch {
        return [];
    }
}

// persists to local storage to survive a refresh or a new tab
export function saveFavorites(userId: string, isbns: string[]): void {
    localStorage.setItem(favoritesKey(userId), JSON.stringify(isbns));
}

// PURE function that returns a new array with the new ISBN added, if it doesn't already exist in the array.
export function addIsbn(isbns: string[], isbn: string): string[] {
    const normalizedIsbn = normalizeIsbn(isbn);
    if (!isbns.includes(normalizedIsbn)) {
        // creates a new array with the new ISBN added instead of mutating the existing array. 
        // Mutating the existing array would not trigger a re-render, but creating a new one will.
        return [...isbns, normalizedIsbn];
    }
    return isbns;
}

// PURE function that returns a new array with the ISBN removed, if it exists in the array.
export function removeIsbn(isbns: string[], isbn: string): string[] {
    const normalizedIsbn = normalizeIsbn(isbn);
    if (isbns.includes(normalizedIsbn)) {
        return isbns.filter(item => item !== normalizedIsbn);
    }
    return isbns;
}