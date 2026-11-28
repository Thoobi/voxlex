import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import {
  narrateChapter,
  getNarrationTimings,
  type Chapter,
  type ChapterSummary,
} from '@/service/book/books';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';

/** Asks the server to narrate a chapter. The chapter query then polls until it's ready. */
export const useNarrateChapter = () =>
  useMutation({
    mutationFn: async ({ bookId, index }: { bookId: string; index: number }) =>
      unwrap(await narrateChapter(bookId, index)).narration,
    onSuccess: (narration, { bookId, index }) => {
      queryClient.setQueryData<Chapter>(queryKeys.chapter(bookId, index), (chapter) =>
        chapter ? { ...chapter, ...narration } : chapter
      );
      queryClient.setQueryData<ChapterSummary[]>(queryKeys.chapters(bookId), (list) =>
        list?.map((c) => (c.chapter_index === index ? { ...c, ...narration } : c))
      );
    },
  });

/** Word timings for a narrated chapter. Each narration has its own URL, so cache forever. */
export const useNarrationTimings = (url: string | null) =>
  useQuery({
    queryKey: queryKeys.narrationTimings(url ?? ''),
    enabled: !!url,
    queryFn: () => getNarrationTimings(url!),
    staleTime: Infinity,
  });
