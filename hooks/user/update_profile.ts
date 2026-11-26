import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { updateMe, type UpdateMeInput } from '@/service/auth';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { useUserstore } from '@/store/user';

/** PATCH /me: change username and/or upload/remove the profile picture. 409 = username taken. */
export const useUpdateProfile = () => {
  const setUser = useUserstore((s) => s.setUser);
  const mutation = useMutation({
    mutationFn: async (data: UpdateMeInput) => unwrap(await updateMe(data)),
    onSuccess: (me) => {
      setUser(me);
      queryClient.setQueryData(queryKeys.me, me);
    },
  });

  return mutation;
};
