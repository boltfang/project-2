const FAVORITES_KEY_PREFIX = "project2.favorites.v2.";

function favoritesKey(userId: string): string {
    return `${FAVORITES_KEY_PREFIX}${userId}`;
}

// cleans the slug by removing spaces
export function normalizeSlug(slug: string): string {
    return slug.replace(/\s/g, '').toLowerCase();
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

// persists to local storage
export function saveFavorites(userId: string, slugs: string[]): void {
    localStorage.setItem(favoritesKey(userId), JSON.stringify(slugs));
}

// PURE function that returns a new array with the new slug added, if it doesn't already exist in the array.
export function addSlug(slugs: string[], slug: string): string[] {
    const normalizedSlug = normalizeSlug(slug);
    if (!slugs.includes(normalizedSlug)) {
        // creates a new array with the new slug added instead of mutating the existing array. 
        // Mutating the existing array would not trigger a re-render, but creating a new one will.
        return [...slugs, normalizedSlug];
    }
    return slugs;
}

// PURE function that returns a new array with the slug removed, if it exists in the array.
export function removeSlug(slugs: string[], slug: string): string[] {
    const normalizedSlug = normalizeSlug(slug);
    if (slugs.includes(normalizedSlug)) {
        return slugs.filter(item => item !== normalizedSlug);
    }
    return slugs;
}