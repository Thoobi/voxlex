import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { getChapter } from '@/service/book/books';
import { queryKeys } from '@/hooks/query_keys';

/** One chapter with its content blocks. `index` starts at 1; pass `null` to skip fetching. */
export const useChapter = (bookId: string | null, index: number | null) => {
  const query = useQuery({
    queryKey: queryKeys.chapter(bookId ?? '', index ?? 0),
    enabled: !!bookId && !!index,
    queryFn: async () => unwrap(await getChapter(bookId!, index!)).chapter,
    staleTime: Infinity,
  });

  return query;
};
