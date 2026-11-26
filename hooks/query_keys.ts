export const queryKeys = {
  me: ['me'] as const,
  books: ['books'] as const,
  characters: ['me', 'characters'] as const,
  tbr: ['me', 'tbr'] as const,
  shelves: ['shelves'] as const,
  shelfBooks: (shelfId: string) => ['shelves', shelfId, 'books'] as const,
  chapters: (bookId: string) => ['books', bookId, 'chapters'] as const,
  chapter: (bookId: string, index: number) => ['books', bookId, 'chapters', index] as const,
};
