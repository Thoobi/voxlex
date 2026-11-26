import { useMutation } from '@tanstack/react-query';
import { logout } from '@/service/auth';
import { useSessionStore } from '@/store/session';

/**
 * Signs out locally right away (so it's instant offline or while the server cold-starts), then
 * revokes the refresh token server-side. Clearing the tokens resets the profile, the auth flow
 * and the query cache (see store/auth.ts), and the root layout routes to the auth screens.
 */
export const useLogout = () => {
  const mutation = useMutation({
    mutationFn: async () => {
      const { refreshToken, clearTokens } = useSessionStore.getState();
      clearTokens();
      if (refreshToken) await logout({ refresh_token: refreshToken });
    },
  });

  return mutation;
};
