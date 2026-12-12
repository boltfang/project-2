const OPEN_BOOK_RANK_API_URL = "https://openbookrank.com/api/v1";

export interface Category {
    category: string;
    name: string;
    names: Record<string, string>;
    count: number;
    url: string;
    api: string;
};

interface CategoriesResponse {
    categories: Category[];
}

async function getAllCategories(): Promise<Category[]> {
    const response = await fetch(`${OPEN_BOOK_RANK_API_URL}/rankings/index.json`);

    if (!response.ok) {
        throw new Error(`Failed to fetch all categories: ${response.status} ${response.statusText}`);
    }

    const data: CategoriesResponse = await response.json();
    return data.categories;
}

export { getAllCategories };