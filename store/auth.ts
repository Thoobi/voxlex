import { create } from 'zustand';
import { queryClient } from '@/lib/query_client';
import { useSessionStore } from '@/store/session';
import { useUserstore } from '@/store/user';
import { usePlayerStore } from '@/store/player';
import { useNoticesStore } from '@/store/notices';

/**
 * Client-side state for the auth screens. API calls live in `hooks/auth/*` (TanStack Query);
 * tokens live in `useSessionStore`, the profile in `useUserstore`.
 */
interface AuthState {
  emailOtp: string;
  setEmailOtp: (emailOtp: string) => void;
  agreedToTerms: boolean;
  setAgreedToTerms: (agreedToTerms: boolean) => void;

  /** Email waiting for an OTP (verification or password reset). */
  pendingEmail: string;
  /** Held in memory only (never persisted) so we can sign in right after verification. */
  pendingPassword: string;
  setPending: (email: string, password?: string) => void;
  resetFlow: () => void;
}

const emptyFlow = { pendingEmail: '', pendingPassword: '', emailOtp: '' };

export const useAuthstore = create<AuthState>()((set) => ({
  setEmailOtp: (emailOtp) => set({ emailOtp }),
  agreedToTerms: false,
  setAgreedToTerms: (agreedToTerms) => set({ agreedToTerms }),

  ...emptyFlow,
  setPending: (pendingEmail, pendingPassword = '') => set({ pendingEmail, pendingPassword }),
  resetFlow: () => set(emptyFlow),
}));

// Whenever the session ends (logout, or the API client failing to refresh), drop the profile,
// the auth flow and all cached server data. The root layout then routes to the auth screens.
useSessionStore.subscribe((state, prev) => {
  if (prev.refreshToken && !state.refreshToken) {
    useUserstore.getState().clearUser();
    usePlayerStore.getState().clearCurrentlyPlaying();
    useNoticesStore.getState().clearNotices();
    useAuthstore.getState().resetFlow();
    queryClient.clear();
  }
});
