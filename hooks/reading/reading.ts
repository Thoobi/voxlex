import { useMutation, useQuery } from '@tanstack/react-query';
import { ApiError, unwrap } from '@/service/apiclient';
import {
  getReadingPosition,
  saveReadingPosition,
  clearReadingPosition,
  getHighlights,
  createHighlight,
  updateHighlight,
  deleteHighlight,
  getWords,
  saveWord,
  deleteWord,
  getDictionaryEntry,
  type Highlight,
  type HighlightColor,
  type HighlightInput,
  type BankWord,
  type BankWordInput,
  type ReadingPosition,
} from '@/service/reading';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';

// --- Where I stopped ----------------------------------------------------------------------------

export const useReadingPosition = (bookId: string | null) =>
  useQuery({
    queryKey: queryKeys.readingPosition(bookId ?? ''),
    enabled: !!bookId,
    queryFn: async () => unwrap(await getReadingPosition(bookId!)).progress ?? null,
  });

export const useSaveReadingPosition = () =>
  useMutation({
    mutationFn: async ({
      bookId,
      ...body
    }: {
      bookId: string;
      chapter_index: number;
      block_index: number;
    }) => unwrap(await saveReadingPosition(bookId, body)).progress,
    onSuccess: (position, { bookId }) =>
      queryClient.setQueryData<ReadingPosition | null>(queryKeys.readingPosition(bookId), position),
  });

export const useClearReadingPosition = () =>
  useMutation({
    mutationFn: async (bookId: string) => unwrap(await clearReadingPosition(bookId)),
    onSuccess: (_d, bookId) =>
      queryClient.setQueryData<ReadingPosition | null>(queryKeys.readingPosition(bookId), null),
  });

// --- Highlights ---------------------------------------------------------------------------------

const setHighlights = (
  bookId: string,
  chapter: number,
  update: (list: Highlight[]) => Highlight[]
) =>
  queryClient.setQueryData<Highlight[]>(queryKeys.highlights(bookId, chapter), (list) =>
    update(list ?? [])
  );

/** One chapter's highlights. Pass `null` to skip fetching. */
export const useHighlights = (bookId: string | null, chapterIndex: number | null) =>
  useQuery({
    queryKey: queryKeys.highlights(bookId ?? '', chapterIndex ?? 0),
    enabled: !!bookId && !!chapterIndex,
    queryFn: async () => unwrap(await getHighlights(bookId!, chapterIndex!)).highlights ?? [],
  });

export const useCreateHighlight = () =>
  useMutation({
    mutationFn: async ({ bookId, ...input }: HighlightInput & { bookId: string }) =>
      unwrap(await createHighlight(bookId, input)).highlight,
    onSuccess: (h) => setHighlights(h.book_id, h.chapter_index, (list) => [...list, h]),
  });

export const useUpdateHighlight = () =>
  useMutation({
    mutationFn: async ({ highlight, color }: { highlight: Highlight; color: HighlightColor }) =>
      unwrap(await updateHighlight(highlight.id, { color })).highlight,
    onSuccess: (h) =>
      setHighlights(h.book_id, h.chapter_index, (list) => list.map((x) => (x.id === h.id ? h : x))),
  });

export const useDeleteHighlight = () =>
  useMutation({
    mutationFn: async (highlight: Highlight) => unwrap(await deleteHighlight(highlight.id)),
    onSuccess: (_d, h) =>
      setHighlights(h.book_id, h.chapter_index, (list) => list.filter((x) => x.id !== h.id)),
  });

// --- Word bank ----------------------------------------------------------------------------------

export const useWords = () =>
  useQuery({
    queryKey: queryKeys.words,
    queryFn: async () => unwrap(await getWords()).words ?? [],
  });

export const useSaveWord = () =>
  useMutation({
    mutationFn: async (input: BankWordInput) => unwrap(await saveWord(input)).word,
    // The server returns the existing row for a word already saved: don't list it twice
    onSuccess: (word) =>
      queryClient.setQueryData<BankWord[]>(queryKeys.words, (list) =>
        list ? [word, ...list.filter((w) => w.id !== word.id)] : list
      ),
  });

export const useDeleteWord = () =>
  useMutation({
    mutationFn: async (word: BankWord) => unwrap(await deleteWord(word.id)),
    onSuccess: (_d, word) =>
      queryClient.setQueryData<BankWord[]>(queryKeys.words, (list) =>
        list?.filter((w) => w.id !== word.id)
      ),
  });

// --- Dictionary -------------------------------------------------------------------------------

/** A word's dictionary entry. Cached for the session; pass `null` to skip. */
export const useDictionary = (word: string | null) =>
  useQuery({
    queryKey: queryKeys.dictionary(word?.toLowerCase() ?? ''),
    enabled: !!word,
    queryFn: async () => unwrap(await getDictionaryEntry(word!)).entry,
    staleTime: Infinity,
    // Not found / unavailable / rate limited won't change on an immediate retry
    retry: (count, err) =>
      count < 1 && !(err instanceof ApiError && [404, 422, 429, 503].includes(err.statusCode ?? 0)),
  });
