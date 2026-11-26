import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { register } from '@/service/auth';
import { useAuthstore } from '@/store/auth';

interface RegisterInput {
  email: string;
  username: string;
  password: string;
}

/** Creates an unverified account and emails a 5-digit code. 409 = email/username taken. */
export const useRegister = () => {
  const setPending = useAuthstore((s) => s.setPending);
  const setEmailOtp = useAuthstore((s) => s.setEmailOtp);
  const mutation = useMutation({
    mutationFn: async (data: RegisterInput) => unwrap(await register(data)),
    onSuccess: (data, { email, password }) => {
      setPending(data?.email ?? email, password);
      setEmailOtp('');
    },
  });

  return mutation;
};
