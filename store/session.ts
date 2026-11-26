import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { secureJSONStorage } from '@/lib/secure_storage';

export interface Tokens {
  access_token: string;
  refresh_token: string;
  /** Seconds until the access token expires (returned by login/refresh; not stored). */
  expires_in?: number;
}

interface SessionState {
  accessToken: string | null;
  refreshToken: string | null;
  /** True once the saved tokens have been loaded from secure storage. */
  hasHydrated: boolean;
  setTokens: (tokens: Tokens) => void;
  clearTokens: () => void;
}

/**
 * Auth tokens, persisted to secure storage. This store has no dependencies on the API client,
 * so the client can read it directly (`useSessionStore.getState()`) without a circular import.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      hasHydrated: false,
      setTokens: ({ access_token, refresh_token }) =>
        set({ accessToken: access_token, refreshToken: refresh_token }),
      clearTokens: () => set({ accessToken: null, refreshToken: null }),
    }),
    {
      name: 'voxlex-session',
      storage: secureJSONStorage,
      partialize: ({ accessToken, refreshToken }) => ({ accessToken, refreshToken }),
      onRehydrateStorage: () => () => useSessionStore.setState({ hasHydrated: true }),
    }
  )
);

/**
 * Signed in = we hold a refresh token. `null` while the saved session is still loading.
 * The API client clears the tokens when a refresh fails, which flips this to false.
 */
export const useIsAuthenticated = () =>
  useSessionStore((s) => (s.hasHydrated ? !!s.refreshToken : null));
