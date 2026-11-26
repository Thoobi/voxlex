import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { deleteBook, type Book } from '@/service/book/books';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { usePlayerStore } from '@/store/player';

/**
 * Deletes a book. The card disappears immediately (optimistic) and comes back if the server
 * refuses. Also stops showing it in the player and drops its cached chapters.
 */
export const useDeleteBook = () => {
  const mutation = useMutation({
    mutationFn: async (bookId: string) => unwrap(await deleteBook(bookId)),
    onMutate: async (bookId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.books, exact: true });
      const previous = queryClient.getQueryData<Book[]>(queryKeys.books);
      queryClient.setQueryData<Book[]>(queryKeys.books, (books) =>
        books?.filter((b) => b.id !== bookId)
      );
      return { previous };
    },
    onError: (_error, _bookId, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.books, context.previous);
    },
    onSuccess: (_data, bookId) => {
      const { currentlyPlaying, clearCurrentlyPlaying } = usePlayerStore.getState();
      if (currentlyPlaying?.id === bookId) clearCurrentlyPlaying();
      queryClient.removeQueries({ queryKey: queryKeys.chapters(bookId).slice(0, 2) });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.books, exact: true });
    },
  });

  return mutation;
};
