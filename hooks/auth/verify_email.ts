import { useMutation } from '@tanstack/react-query';
import { unwrap, ApiError } from '@/service/apiclient';
import { verifyEmail, login } from '@/service/auth';
import { useAuthstore } from '@/store/auth';
import { completeLogin } from '@/hooks/auth/login';

/**
 * Verifies the pending email. If we still hold the password from register/login, signs in
 * straight away and resolves `{ loggedIn: true }`; otherwise the user goes back to login.
 * 401 wrong code, 404 expired/no code, 429 too many attempts.
 */
export const useVerifyEmail = () => {
  const mutation = useMutation({
    mutationFn: async (code: string) => {
      const { pendingEmail, pendingPassword } = useAuthstore.getState();
      try {
        unwrap(await verifyEmail({ email: pendingEmail, code }));
      } catch (error) {
        // 409 = already verified, fine to continue
        if (!(error instanceof ApiError && error.statusCode === 409)) throw error;
      }

      if (!pendingPassword) return { loggedIn: false };
      const res = await login({ email: pendingEmail, password: pendingPassword });
      if (!res.status || !res.data) return { loggedIn: false };
      completeLogin(res.data);
      return { loggedIn: true };
    },
    onSuccess: () => {
      useAuthstore.getState().setEmailOtp('');
    },
  });

  return mutation;
};
