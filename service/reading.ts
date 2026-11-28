import { apiclient, type ApiResponse } from '@/service/apiclient';

// Reading position ("where I stopped"), highlights, the word bank and the dictionary.

/** Where the reader marked they stopped in a book. */
export interface ReadingPosition {
  book_id: string;
  /** Starts at 1 */
  chapter_index: number;
  /** Index into the chapter's display blocks */
  block_index: number;
  /** 0–100 */
  progress_percent: number;
  updated_at: string;
}

export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink'] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export interface Highlight {
  id: string;
  book_id: string;
  chapter_index: number;
  block_index: number;
  /** UTF-16 offsets into the block's text, end exclusive */
  start: number;
  end: number;
  text: string;
  color: HighlightColor;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface HighlightInput {
  chapter_index: number;
  block_index: number;
  start: number;
  end: number;
  text: string;
  color: HighlightColor;
  note?: string | null;
}

/** A saved word in the word bank. */
export interface BankWord {
  id: string;
  word: string;
  definition: string;
  /** The sentence it was found in */
  context_snippet: string | null;
  book_id: string | null;
  book_title: string | null;
  chapter_index: number | null;
  created_at: string;
}

export interface BankWordInput {
  word: string;
  definition: string;
  context_snippet?: string | null;
  book_id?: string | null;
  chapter_index?: number | null;
  block_index?: number | null;
}

export interface DictionaryDefinition {
  definition: string;
  example: string | null;
  synonyms: string[];
}

export interface DictionaryMeaning {
  part_of_speech: string;
  definitions: DictionaryDefinition[];
}

/** A dictionary entry (Free Dictionary API, with Datamuse as the fallback), cached server-side. */
export interface DictionaryEntry {
  word: string;
  /** e.g. "/ˌserənˈdipədē/" */
  phonetic: string | null;
  /** Pronunciation MP3, if the source has one */
  audio_url: string | null;
  meanings: DictionaryMeaning[];
  source: 'free-dictionary' | 'datamuse' | (string & {});
  /** Credit to show with the definitions, e.g. "Definitions from Wiktionary, CC BY-SA 4.0" */
  attribution: string;
}

/** Some DELETEs answer 204 with no body: axios gives '' for it, which isn't an ApiResponse. */
const emptyOk = <T>(res: ApiResponse<T>, message: string): ApiResponse<T> =>
  res && typeof res === 'object' ? res : { status: true, message };

export const getReadingPosition = (bookId: string) =>
  apiclient.get<{ progress: ReadingPosition | null }>(`books/${bookId}/progress`);
export const saveReadingPosition = (
  bookId: string,
  body: { chapter_index: number; block_index: number }
) => apiclient.put<{ progress: ReadingPosition }>(`books/${bookId}/progress`, body);
export const clearReadingPosition = async (bookId: string) =>
  emptyOk(await apiclient.delete<null>(`books/${bookId}/progress`), 'Position cleared');

export const getHighlights = (bookId: string, chapterIndex: number) =>
  apiclient.get<{ highlights: Highlight[] }>(
    `books/${bookId}/highlights?chapter_index=${chapterIndex}`
  );
export const createHighlight = (bookId: string, body: HighlightInput) =>
  apiclient.post<{ highlight: Highlight }>(`books/${bookId}/highlights`, body);
export const updateHighlight = (
  id: string,
  body: { color?: HighlightColor; note?: string | null }
) => apiclient.patch<{ highlight: Highlight }>(`highlights/${id}`, body);
export const deleteHighlight = async (id: string) =>
  emptyOk(await apiclient.delete<null>(`highlights/${id}`), 'Highlight removed');

export const getWords = () => apiclient.get<{ words: BankWord[] }>('words');
export const saveWord = (body: BankWordInput) => apiclient.post<{ word: BankWord }>('words', body);
export const deleteWord = async (id: string) =>
  emptyOk(await apiclient.delete<null>(`words/${id}`), 'Word removed');

/** 404 = no definition found; 503 = the dictionary is unavailable; 429 = slow down. */
export const getDictionaryEntry = (word: string) =>
  apiclient.get<{ entry: DictionaryEntry }>(`dictionary/${encodeURIComponent(word)}`);
