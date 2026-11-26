import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/service/apiclient';

// Shared so non-React code (e.g. the session-ended handler) can clear the cache.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry 4xx (bad token, not found, ...); retry network/5xx once.
      // Expired access tokens are already refreshed + retried by the API client.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.statusCode && error.statusCode < 500) &&
        failureCount < 1,
    },
  },
});
