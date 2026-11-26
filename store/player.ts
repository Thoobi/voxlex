import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureJSONStorage } from '@/lib/secure_storage';
import type { Book } from '@/service/book/books';
import { displayAuthor } from '@/lib/book_text';

/** The book open in the reader, shown in the mini/full player. */
export interface CurrentlyPlayingProps {
  id: string;
  name: string;
  author: {
    name: string;
  };
  coverUrl: string | null;
  /** Chapter being read, starting at 1 */
  chapterIndex: number;
  chapterTitle: string;
  total_chapter: number;
  /** Percent through the book, by chapter (0–100) */
  progress: number;
  isFavorite: boolean;
}

interface PlayerState {
  /** null until a book is opened in the reader; the player is hidden while null. */
  currentlyPlaying: CurrentlyPlayingProps | null;
  setCurrentlyPlaying: (currentlyPlaying: CurrentlyPlayingProps | null) => void;
  /** Called by the reader whenever a chapter is shown. Keeps favorite state for the same book. */
  setReading: (book: Book, chapterIndex: number, chapterTitle: string) => void;
  clearCurrentlyPlaying: () => void;
  animateIndexValue: number;
  setAnimatedIndexValue: (animatedIndexValue: number) => void;
  isPlaying: boolean;
  setIsPlaying: (isPlaying: boolean) => void;
  setIsFavorite: (isFavorite: boolean) => void;
  isReadAlong: boolean;
  setIsReadAlong: (isReadAlong: boolean) => void;
  isNotes: boolean;
  setIsNotes: (isNotes: boolean) => void;
}

/**
 * Player state. Only `currentlyPlaying` is persisted, so the book you were reading (and its
 * chapter) is back in the mini player after a restart. Playback/UI flags always start fresh.
 */
export const usePlayerStore = create<PlayerState>()(
  persist(
    (set) => ({
      currentlyPlaying: null,
      setCurrentlyPlaying: (currentlyPlaying) =>
        set(() => ({
          currentlyPlaying: currentlyPlaying,
        })),
      setReading: (book, chapterIndex, chapterTitle) =>
        set((state) => {
          const total = Math.max(book.total_chapters, chapterIndex, 1);
          return {
            currentlyPlaying: {
              id: book.id,
              name: book.title,
              author: { name: displayAuthor(book.author) ?? '' },
              coverUrl: book.cover_url,
              chapterIndex,
              chapterTitle,
              total_chapter: total,
              progress: Math.round((chapterIndex / total) * 100),
              isFavorite:
                state.currentlyPlaying?.id === book.id && state.currentlyPlaying.isFavorite,
            },
          };
        }),
      clearCurrentlyPlaying: () => set({ currentlyPlaying: null, isPlaying: false }),
      animateIndexValue: 0,
      setAnimatedIndexValue: (animatedIndexValue) =>
        set(() => ({
          animateIndexValue: animatedIndexValue,
        })),
      isPlaying: false,
      setIsPlaying: (isPlaying) =>
        set(() => ({
          isPlaying: isPlaying,
        })),
      // isFavorite: false,
      setIsFavorite: (isFavorite) =>
        set((state) => ({
          currentlyPlaying: state.currentlyPlaying
            ? { ...state.currentlyPlaying, isFavorite }
            : null,
        })),
      isReadAlong: false,
      setIsReadAlong: (isReadAlong) =>
        set(() => ({
          isReadAlong: isReadAlong,
        })),
      isNotes: false,
      setIsNotes: (isNotes) =>
        set(() => ({
          isNotes: isNotes,
        })),
    }),
    {
      name: 'voxlex-player',
      storage: secureJSONStorage,
      partialize: ({ currentlyPlaying }) => ({ currentlyPlaying }),
    }
  )
);
