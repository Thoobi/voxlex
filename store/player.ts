import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { batchedSecureJSONStorage } from '@/lib/secure_storage';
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
  /** Moves the player to another chapter of the current book, at its first paragraph. */
  goToChapter: (chapterIndex: number, chapterTitle: string) => void;
  /** Paragraph (display block) being narrated in the current chapter, starting at 0. */
  blockIndex: number;
  setBlockIndex: (blockIndex: number) => void;
  /** The server has no narration configured (503): stop asking for it this session. */
  narrationUnavailable: boolean;
  setNarrationUnavailable: (narrationUnavailable: boolean) => void;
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
  /**
   * Read Along / Notes were opened at least once for this book. They're created on first open,
   * then kept and slid in and out, so opening and closing again is just the animation.
   */
  readAlongMounted: boolean;
  notesMounted: boolean;
  /**
   * The seek bar is being dragged: the narrated paragraph follows the finger, and the audio
   * jumps there only when it's let go.
   */
  scrubbing: boolean;
  setScrubbing: (scrubbing: boolean) => void;
  /** Position through the current chapter, 0–1, smooth within a paragraph while audio plays */
  chapterProgress: number;
  setChapterProgress: (chapterProgress: number) => void;
}

/**
 * Player state. Only `currentlyPlaying` and `blockIndex` are persisted, so the book you were
 * reading (chapter and paragraph) is back in the mini player after a restart. Playback/UI flags always start fresh.
 */
export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      currentlyPlaying: null,
      setCurrentlyPlaying: (currentlyPlaying) =>
        set(() => ({
          currentlyPlaying: currentlyPlaying,
        })),
      setReading: (book, chapterIndex, chapterTitle) => {
        // Nothing changed (the reader re-opening the same chapter): don't touch the store, or the
        // player, mini player and everything showing the book would redraw for nothing
        const playing = get().currentlyPlaying;
        if (
          playing &&
          playing.id === book.id &&
          playing.chapterIndex === chapterIndex &&
          playing.chapterTitle === chapterTitle &&
          playing.name === book.title &&
          playing.coverUrl === book.cover_url &&
          playing.author.name === (displayAuthor(book.author) ?? '') &&
          playing.total_chapter === Math.max(book.total_chapters, chapterIndex, 1)
        ) {
          return;
        }
        set((state) => {
          const total = Math.max(book.total_chapters, chapterIndex, 1);
          const sameChapter =
            state.currentlyPlaying?.id === book.id &&
            state.currentlyPlaying.chapterIndex === chapterIndex;
          return {
            blockIndex: sameChapter ? state.blockIndex : 0,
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
        });
      },
      goToChapter: (chapterIndex, chapterTitle) =>
        set((state) => {
          const playing = state.currentlyPlaying;
          if (!playing) return {};
          return {
            blockIndex: 0,
            currentlyPlaying: {
              ...playing,
              chapterIndex,
              chapterTitle,
              progress: Math.round((chapterIndex / Math.max(playing.total_chapter, 1)) * 100),
            },
          };
        }),
      blockIndex: 0,
      setBlockIndex: (blockIndex) => set({ blockIndex }),
      narrationUnavailable: false,
      setNarrationUnavailable: (narrationUnavailable) => set({ narrationUnavailable }),
      clearCurrentlyPlaying: () =>
        set({
          currentlyPlaying: null,
          isPlaying: false,
          blockIndex: 0,
          isReadAlong: false,
          isNotes: false,
          readAlongMounted: false,
          notesMounted: false,
        }),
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
        set((state) => ({ isReadAlong, readAlongMounted: state.readAlongMounted || isReadAlong })),
      isNotes: false,
      setIsNotes: (isNotes) =>
        set((state) => ({ isNotes, notesMounted: state.notesMounted || isNotes })),
      readAlongMounted: false,
      notesMounted: false,
      scrubbing: false,
      setScrubbing: (scrubbing) => set({ scrubbing }),
      chapterProgress: 0,
      setChapterProgress: (chapterProgress) => set({ chapterProgress }),
    }),
    {
      name: 'voxlex-player',
      // Batched: blockIndex changes every few seconds while playing
      storage: batchedSecureJSONStorage,
      partialize: ({ currentlyPlaying, blockIndex }) => ({ currentlyPlaying, blockIndex }),
    }
  )
);
