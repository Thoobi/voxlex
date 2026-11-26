import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { getBooks } from '@/service/book/books';
import { queryKeys } from '@/hooks/query_keys';
import { useIsAuthenticated } from '@/store/session';
import { usePlayerStore } from '@/store/player';

const PROCESSING_POLL_MS = 5000;

/**
 * GET /books. Uploaded books are parsed in the background, so while any book is still
 * `processing` this re-fetches every 5s until they're all `ready` or `failed`.
 */
export const useBooks = () => {
  const isAuthenticated = useIsAuthenticated();
  const query = useQuery({
    queryKey: queryKeys.books,
    enabled: isAuthenticated === true,
    queryFn: async () => {
      const raw = unwrap(await getBooks()).books ?? [];
      // Never render the same book twice (duplicate ids would break list keys)
      const books = raw.filter((b, i) => raw.findIndex((x) => x.id === b.id) === i);
      // The saved "currently reading" book was deleted: drop it so the mini player disappears
      const { currentlyPlaying, clearCurrentlyPlaying } = usePlayerStore.getState();
      if (currentlyPlaying && !books.some((b) => b.id === currentlyPlaying.id)) {
        clearCurrentlyPlaying();
      }
      return books;
    },
    refetchInterval: (q) =>
      q.state.data?.some((book) => book.status === 'processing') ? PROCESSING_POLL_MS : false,
  });

  return query;
};
