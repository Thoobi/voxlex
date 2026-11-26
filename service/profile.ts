import { apiclient } from '@/service/apiclient';

// Character picks and TBR list. Shapes from the backend's openapi.yaml (/docs).

export interface CharacterPick {
  id: string;
  name: string;
  book_title: string;
  /** Set when the character is from a book in the library */
  book_id: string | null;
  note: string | null;
  /** Not supported yet: always null */
  image_url: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface CharacterInput {
  name: string;
  book_title: string;
  book_id?: string | null;
  note?: string | null;
}

/** Max 20 per user (400 beyond that). */
export const CHARACTER_LIMIT = 20;

export const getCharacters = () => apiclient.get<{ characters: CharacterPick[] }>('me/characters');
export const createCharacter = (body: CharacterInput) =>
  apiclient.post<{ character: CharacterPick }>('me/characters', body);
export const updateCharacter = (id: string, body: Partial<CharacterInput>) =>
  apiclient.patch<{ character: CharacterPick }>(`me/characters/${id}`, body);
export const deleteCharacter = (id: string) => apiclient.delete(`me/characters/${id}`);

export interface TbrItem {
  id: string;
  title: string;
  author: string | null;
  /** Set when it's a book in the library (null again if that book is deleted) */
  book_id: string | null;
  cover_url: string | null;
  note: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TbrInput {
  /** Required unless book_id is given (then it defaults from the book) */
  title?: string;
  author?: string | null;
  book_id?: string | null;
  note?: string | null;
}

/** 409 when the book is already on the list. */
export const getTbr = () => apiclient.get<{ items: TbrItem[] }>('me/tbr');
export const createTbrItem = (body: TbrInput) => apiclient.post<{ item: TbrItem }>('me/tbr', body);
export const updateTbrItem = (id: string, body: TbrInput) =>
  apiclient.patch<{ item: TbrItem }>(`me/tbr/${id}`, body);
export const deleteTbrItem = (id: string) => apiclient.delete(`me/tbr/${id}`);
