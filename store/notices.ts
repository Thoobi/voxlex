import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureJSONStorage } from '@/lib/secure_storage';

interface NoticesState {
  /** Scanned books whose "this is a scanned book" notice the user has dismissed. */
  dismissedScannedIds: string[];
  dismissScanned: (bookIds: string[]) => void;
  clearNotices: () => void;
}

/** One-time notices the user has dismissed. Persisted so they stay dismissed across restarts. */
export const useNoticesStore = create<NoticesState>()(
  persist(
    (set) => ({
      dismissedScannedIds: [],
      dismissScanned: (bookIds) =>
        set((state) => ({
          dismissedScannedIds: Array.from(new Set([...state.dismissedScannedIds, ...bookIds])),
        })),
      clearNotices: () => set({ dismissedScannedIds: [] }),
    }),
    { name: 'voxlex-notices', storage: secureJSONStorage }
  )
);
