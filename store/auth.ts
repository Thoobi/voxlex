import { create } from 'zustand';

interface AuthState {
  username: string;
  setUsername: (username: string) => void;
  emailOtp: string;
  setEmailOtp: (emailOtp: string) => void;
  agreedToTerms: boolean;
  setAgreedToTerms: (agreedToTerms: boolean) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (isAuthenticated: boolean) => void;
}

export const useAuthstore = create<AuthState>((set) => ({
  username: 'Wale Jola',
  setUsername: (username) =>
    set(() => ({
      username: username,
    })),
  emailOtp: '',
  setEmailOtp: (emailOtp) =>
    set(() => ({
      emailOtp: emailOtp,
    })),
  agreedToTerms: false,
  setAgreedToTerms: (agreedToTerms) =>
    set(() => ({
      agreedToTerms: agreedToTerms,
    })),
  isAuthenticated: true,
  setIsAuthenticated: (isAuthenticated) =>
    set(() => ({
      isAuthenticated: isAuthenticated,
    })),
}));
