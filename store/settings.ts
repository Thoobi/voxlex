import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureJSONStorage } from '@/lib/secure_storage';

export type ReaderTextSize = 'small' | 'medium' | 'large';

/** Reader paragraph size + line height per setting (headings scale with it). */
export const READER_TEXT_SIZES: Record<ReaderTextSize, { fontSize: number; lineHeight: number }> = {
  small: { fontSize: 14, lineHeight: 24 },
  medium: { fontSize: 16, lineHeight: 28 },
  large: { fontSize: 19, lineHeight: 32 },
};

interface SettingsState {
  readerTextSize: ReaderTextSize;
  setReaderTextSize: (size: ReaderTextSize) => void;
}

/** App preferences, kept on this device. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      readerTextSize: 'medium',
      setReaderTextSize: (readerTextSize) => set({ readerTextSize }),
    }),
    { name: 'voxlex-settings', storage: secureJSONStorage }
  )
);
