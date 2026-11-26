import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureJSONStorage } from '@/lib/secure_storage';
import type { Me, UserSummary } from '@/service/auth';

interface UserProfile {
  id: string | null;
  email: string;
  username: string;
  isVerified: boolean;
  createdAt: string | null;
  pfp: string | null;
  bio: string | null;
  isPremiumUser: boolean;
}

interface UserState extends UserProfile {
  setUser: (user: UserSummary | Me) => void;
  clearUser: () => void;
  setUsername: (username: string) => void;
  setPfp: (pfp: string) => void;
  setPremiumUser: (isPremium: boolean) => void;
}

const emptyProfile: UserProfile = {
  id: null,
  email: '',
  username: '',
  isVerified: false,
  createdAt: null,
  pfp: null,
  bio: null,
  isPremiumUser: false,
};

/**
 * The signed-in user's profile: a persisted copy of GET /me so it shows instantly on launch and
 * offline. Kept up to date by `useMe` / `useUpdateProfile` in `hooks/user`.
 */
export const useUserstore = create<UserState>()(
  persist(
    (set) => ({
      ...emptyProfile,
      setUser: (user) =>
        set({
          id: user.id,
          email: user.email,
          username: user.username,
          isVerified: user.is_verified,
          createdAt: 'created_at' in user ? user.created_at : null,
          pfp: user.avatar_url ?? null,
          bio: user.bio ?? null,
        }),
      clearUser: () => set(emptyProfile),
      setUsername: (username) => set({ username }),
      setPfp: (pfp) => set({ pfp }),
      setPremiumUser: (isPremiumUser) => set({ isPremiumUser }),
    }),
    {
      name: 'voxlex-user',
      storage: secureJSONStorage,
      partialize: ({ id, email, username, isVerified, createdAt, pfp, bio, isPremiumUser }) => ({
        id,
        email,
        username,
        isVerified,
        createdAt,
        pfp,
        bio,
        isPremiumUser,
      }),
    }
  )
);
