import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { forgotPassword } from '@/service/auth';
import { useAuthstore } from '@/store/auth';

/** Emails a 5-digit reset code. The backend answers 200 even for unknown emails. */
export const useForgotPassword = () => {
  const setPending = useAuthstore((s) => s.setPending);
  const mutation = useMutation({
    mutationFn: async (email: string) => unwrap(await forgotPassword({ email })),
    onSuccess: (_data, email) => {
      setPending(email);
    },
  });

  return mutation;
};
