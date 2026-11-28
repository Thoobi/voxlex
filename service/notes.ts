import { apiclient, type ApiResponse } from '@/service/apiclient';

/** A saved quote (a paragraph from a chapter) and/or a written note, on one book. */
export interface Note {
  id: string;
  book_id: string;
  /** Starts at 1 */
  chapter_index: number;
  /** Index into the chapter's display blocks (what the reader / Read Along render) */
  block_index: number | null;
  quote: string | null;
  text: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * At least one of `quote` / `text` must be non-empty after trimming, each up to 5000 characters,
 * and `chapter_index` within the book's chapters (422 otherwise).
 */
export interface NoteInput {
  chapter_index: number;
  block_index?: number | null;
  quote?: string | null;
  text?: string | null;
}

/** Longest quote / note text the API accepts */
export const NOTE_MAX = 5000;

/** Newest first. */
export const getNotes = (bookId: string) =>
  apiclient.get<{ notes: Note[] }>(`books/${bookId}/notes`);
export const createNote = (bookId: string, body: NoteInput) =>
  apiclient.post<{ note: Note }>(`books/${bookId}/notes`, body);
export const updateNote = (id: string, body: { text?: string | null }) =>
  apiclient.patch<{ note: Note }>(`notes/${id}`, body);
/** 204 with an empty body (other DELETEs in this API return the usual envelope). */
export const deleteNote = async (id: string): Promise<ApiResponse<null>> => {
  const res = await apiclient.delete<null>(`notes/${id}`);
  // axios gives '' for a 204, which isn't an ApiResponse: treat it as success
  return res && typeof res === 'object' ? res : { status: true, message: 'Note deleted' };
};
