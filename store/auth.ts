import { create } from 'zustand';

interface AuthState {
  agreedToTerms: boolean;
  setAgreedToTerms: (agreedToTerms: boolean) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (isAuthenticated: boolean) => void;
}

export const useAuthstore = create<AuthState>((set) => ({
  agreedToTerms: false,
  setAgreedToTerms: (agreedToTerms) =>
    set(() => ({
      agreedToTerms: agreedToTerms,
    })),
  isAuthenticated: false,
  setIsAuthenticated: (isAuthenticated) =>
    set(() => ({
      isAuthenticated: isAuthenticated,
    })),
}));
