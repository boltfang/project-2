export type Book = {
  slug: string;
  title: string;
  author: string;
  score: number | null;
  year?: number;
  pages?: number;
  hasAwards?: boolean;
  url?: string;
  openLibraryId?: string;
  isbn?: string;
};
