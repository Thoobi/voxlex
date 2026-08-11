import { create } from 'zustand';

interface UserState {
  isPlaying: boolean;
  setIsPlaying: (isPlaying: boolean) => void;
}

export const useUserstore = create<UserState>((set) => ({
  isPlaying: true,
  setIsPlaying: (isPlaying) =>
    set(() => ({
      isPlaying: isPlaying,
    })),
}));
