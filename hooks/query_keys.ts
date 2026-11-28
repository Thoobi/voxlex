export const queryKeys = {
  me: ['me'] as const,
  books: ['books'] as const,
  characters: ['me', 'characters'] as const,
  tbr: ['me', 'tbr'] as const,
  shelves: ['shelves'] as const,
  shelfBooks: (shelfId: string) => ['shelves', shelfId, 'books'] as const,
  chapters: (bookId: string) => ['books', bookId, 'chapters'] as const,
  chapter: (bookId: string, index: number) => ['books', bookId, 'chapters', index] as const,
  notes: (bookId: string) => ['books', bookId, 'notes'] as const,
  narrationTimings: (url: string) => ['narration-timings', url] as const,
  readingPosition: (bookId: string) => ['books', bookId, 'progress'] as const,
  highlights: (bookId: string, chapterIndex: number) =>
    ['books', bookId, 'highlights', chapterIndex] as const,
  words: ['words'] as const,
  dictionary: (word: string) => ['dictionary', word] as const,
};
