import { apiclient } from '@/service/apiclient';

// Shapes from https://voxlex-backend.onrender.com/openapi.yaml

export type BookStatus = 'processing' | 'ready' | 'failed';

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string | null;
  cover_url: string | null;
  description: string | null;
  file_url: string | null;
  total_chapters: number;
  /** Books are parsed in the background after upload; chapters exist once this is `ready`. */
  status: BookStatus;
  /** Why processing failed */
  error: string | null;
  /** Scanned PDF: text comes from OCR and may contain typos, so show the reader a notice. */
  is_scanned: boolean;
  /** Shelves this book is on, in shelf order */
  shelf_ids?: string[];
  created_at: string;
  updated_at: string;
}

/** GET /books: the signed-in user's library. */
export const getBooks = () => apiclient.get<{ books: Book[] }>('books');

export interface ChapterSummary {
  id: string;
  book_id: string;
  /** Starts at 1 */
  chapter_index: number;
  title: string;
  audio_url: string | null;
  tts_status: string;
  /** Characters in content_text */
  text_length: number;
  created_at: string;
  updated_at: string;
}

/** A styled range in a block's text. Offsets are UTF-16 (JS string indexes), end exclusive. */
export interface TextMark {
  type: 'citation' | (string & {});
  start: number;
  end: number;
}

/**
 * One piece of chapter content, in reading order. Empty fields are omitted by the backend.
 * blocks_version 2 adds list/code/footnote, heading levels, text marks and image roles.
 * Unknown types (newer than this app): render as text if they have `text`, otherwise skip.
 */
export type Block =
  | {
      type: 'heading';
      text?: string;
      /** 1 = chapter title, 2–4 = sections (EPUB: 1–6) */ level?: number;
    }
  | { type: 'text'; text?: string; marks?: TextMark[] }
  | {
      type: 'list';
      /** Unordered lists omit `ordered` and `start` */
      ordered?: boolean;
      start?: number;
      items: { text: string; marks?: TextMark[] }[];
    }
  | { type: 'code'; text: string; /** Omitted when unknown */ language?: string }
  | { type: 'footnote'; marker?: string; text: string }
  | {
      type: 'image';
      image_url?: string;
      width?: number;
      height?: number;
      caption?: string;
      /** Icons are small repeated markers (e.g. tip/note animals): never full-width */
      role?: 'figure' | 'icon';
    }
  | {
      type: 'math';
      image_url?: string;
      width?: number;
      height?: number;
      mathml?: string;
      /** What the TTS reads; show it when there's no image */
      spoken?: string;
    };

export interface Chapter extends Omit<ChapterSummary, 'text_length'> {
  /** 2 = paragraph/list/code/footnote blocks from the new parser; 1 (or missing) = old per-page text */
  blocks_version?: number;
  content_html: string;
  /** What the TTS reads */
  content_text: string;
  blocks: Block[];
}

/** GET /books/{id}/chapters: titles + status in reading order, without content. */
export const getChapters = (bookId: string) =>
  apiclient.get<{ chapters: ChapterSummary[] }>(`books/${bookId}/chapters`);

/** GET /books/{id}/chapters/{index}: one chapter with its content. `index` starts at 1. */
export const getChapter = (bookId: string, index: number) =>
  apiclient.get<{ chapter: Chapter }>(`books/${bookId}/chapters/${index}`);

/** DELETE /books: deletes every book and chapter for the user, and their files. */
export const deleteLibrary = () => apiclient.delete('books');

/** DELETE /books/{id}: deletes one book with its chapters and files. */
export const deleteBook = (bookId: string) => apiclient.delete(`books/${bookId}`);

/** PATCH /books/{id}: fixes the title and/or author (each 1–255 chars). Omitted fields are kept. */
export const updateBook = (bookId: string, body: { title?: string; author?: string }) =>
  apiclient.patch<{ book: Book }>(`books/${bookId}`, body);
