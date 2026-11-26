import { useQuery } from '@tanstack/react-query';
import { unwrap, ApiError } from '@/service/apiclient';
import { getMe } from '@/service/auth';
import { queryKeys } from '@/hooks/query_keys';
import { useSessionStore, useIsAuthenticated } from '@/store/session';
import { useUserstore } from '@/store/user';

/**
 * GET /me. Runs only while signed in and copies the result into `useUserstore`, which is
 * persisted so the profile shows instantly on launch and offline.
 * An expired access token is refreshed by the API client; if the refresh fails the session is
 * cleared there. A 404 means the account is gone, so we sign out here.
 */
export const useMe = () => {
  const isAuthenticated = useIsAuthenticated();
  const query = useQuery({
    queryKey: queryKeys.me,
    enabled: isAuthenticated === true,
    queryFn: async () => {
      try {
        const me = unwrap(await getMe());
        useUserstore.getState().setUser(me);
        return me;
      } catch (error) {
        if (error instanceof ApiError && error.statusCode === 404) {
          useSessionStore.getState().clearTokens();
        }
        throw error;
      }
    },
  });

  return query;
};
