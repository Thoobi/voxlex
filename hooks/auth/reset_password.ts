import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { resetPassword } from '@/service/auth';
import { useAuthstore } from '@/store/auth';

interface ResetPasswordInput {
  code: string;
  newPassword: string;
}

/**
 * Sets a new password for the pending email. On success every device is signed out.
 * 401 wrong code, 404 expired/no code, 429 too many attempts.
 */
export const useResetPassword = () => {
  const resetFlow = useAuthstore((s) => s.resetFlow);
  const mutation = useMutation({
    mutationFn: async ({ code, newPassword }: ResetPasswordInput) =>
      unwrap(
        await resetPassword({
          email: useAuthstore.getState().pendingEmail,
          code,
          new_password: newPassword,
        })
      ),
    onSuccess: () => {
      resetFlow();
    },
  });

  return mutation;
};
