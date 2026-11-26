import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { getChapters } from '@/service/book/books';
import { queryKeys } from '@/hooks/query_keys';

/** Chapter list (titles, no content) for a book. Pass `null` to skip fetching. */
export const useChapters = (bookId: string | null) => {
  const query = useQuery({
    queryKey: queryKeys.chapters(bookId ?? ''),
    enabled: !!bookId,
    queryFn: async () => unwrap(await getChapters(bookId!)).chapters ?? [],
    // Chapters don't change once a book is ready
    staleTime: Infinity,
  });

  return query;
};
