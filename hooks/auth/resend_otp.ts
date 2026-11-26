import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { resendOtp } from '@/service/auth';
import { useAuthstore } from '@/store/auth';

/** Resends the verification code to the pending email. 429 = asked again within 60s. */
export const useResendOtp = () => {
  const mutation = useMutation({
    mutationFn: async () =>
      unwrap(await resendOtp({ email: useAuthstore.getState().pendingEmail })),
    onSuccess: () => {
      useAuthstore.getState().setEmailOtp('');
    },
  });

  return mutation;
};
