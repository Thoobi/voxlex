import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { getChapter } from '@/service/book/books';
import { queryKeys } from '@/hooks/query_keys';

/** How often to check a chapter whose narration is queued or being made */
const NARRATION_POLL_MS = 4000;

/** One chapter with its content blocks. `index` starts at 1; pass `null` to skip fetching. */
export const useChapter = (bookId: string | null, index: number | null) => {
  const query = useQuery({
    queryKey: queryKeys.chapter(bookId ?? '', index ?? 0),
    enabled: !!bookId && !!index,
    queryFn: async () => unwrap(await getChapter(bookId!, index!)).chapter,
    // Content never changes once a book is ready; only narration state does, and that's polled
    staleTime: Infinity,
    refetchInterval: (query) => {
      const status = query.state.data?.tts_status;
      return status === 'queued' || status === 'processing' ? NARRATION_POLL_MS : false;
    },
  });

  return query;
};
