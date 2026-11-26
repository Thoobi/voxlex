import { useMutation } from '@tanstack/react-query';
import { unwrap, ApiError } from '@/service/apiclient';
import { login, resendOtp, type LoginData } from '@/service/auth';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { useSessionStore } from '@/store/session';
import { useUserstore } from '@/store/user';
import { useAuthstore } from '@/store/auth';

interface LoginInput {
  email: string;
  password: string;
}

/** Saves the session after a successful login. Setting tokens flips `useIsAuthenticated`. */
export function completeLogin({ access_token, refresh_token, user }: LoginData) {
  useSessionStore.getState().setTokens({ access_token, refresh_token });
  useUserstore.getState().setUser(user);
  useAuthstore.getState().resetFlow();
  queryClient.invalidateQueries({ queryKey: queryKeys.me });
}

/** 401 = wrong email/password, 403 = email not verified (a fresh code is sent automatically). */
export const useLogin = () => {
  const setPending = useAuthstore((s) => s.setPending);
  const mutation = useMutation({
    mutationFn: async (data: LoginInput) => unwrap(await login(data)),
    onSuccess: (data) => {
      completeLogin(data);
    },
    onError: (error, { email, password }) => {
      if (error instanceof ApiError && error.statusCode === 403) {
        // Unverified: send a new code; the screen routes to OTP verification
        setPending(email, password);
        void resendOtp({ email });
      }
    },
  });

  return mutation;
};
