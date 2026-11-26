import { apiclient } from '@/service/apiclient';
import type { Book } from '@/service/book/books';

// User-made categories (Tech, Music, History…). A book can be on several shelves.

export interface Shelf {
  id: string;
  /** 1–40 chars, unique per user (ignoring case): 409 on a taken name */
  name: string;
  emoji: string | null;
  /** "#RRGGBB" */
  color: string | null;
  position: number;
  book_count: number;
  /** Up to 3, from the most recently added books */
  cover_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface ShelfInput {
  name?: string;
  emoji?: string | null;
  color?: string | null;
}

export const SHELF_NAME_MAX = 40;

export const getShelves = () => apiclient.get<{ shelves: Shelf[] }>('shelves');
export const createShelf = (body: ShelfInput & { name: string }) =>
  apiclient.post<{ shelf: Shelf }>('shelves', body);
export const updateShelf = (id: string, body: ShelfInput) =>
  apiclient.patch<{ shelf: Shelf }>(`shelves/${id}`, body);
/** Deletes the shelf only; its books stay in the library. */
export const deleteShelf = (id: string) => apiclient.delete(`shelves/${id}`);
/** Newest added first. */
export const getShelfBooks = (id: string) =>
  apiclient.get<{ books: Book[] }>(`shelves/${id}/books`);
export const removeBookFromShelf = (shelfId: string, bookId: string) =>
  apiclient.delete<{ shelf: Shelf }>(`shelves/${shelfId}/books/${bookId}`);
/** Replaces the full set of shelves for a book; [] takes it off every shelf. */
export const setBookShelves = (bookId: string, shelfIds: string[]) =>
  apiclient.put<{ book: Book }>(`books/${bookId}/shelves`, { shelf_ids: shelfIds });
