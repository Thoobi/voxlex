import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { updateBook, type Book } from '@/service/book/books';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { usePlayerStore } from '@/store/player';

interface UpdateBookInput {
  bookId: string;
  title?: string;
  author?: string;
}

/** Fixes a book's title/author. Updates the library list and the player if it's playing. */
export const useUpdateBook = () => {
  const mutation = useMutation({
    mutationFn: async ({ bookId, ...body }: UpdateBookInput) =>
      unwrap(await updateBook(bookId, body)).book,
    onSuccess: (book) => {
      queryClient.setQueryData<Book[]>(queryKeys.books, (books) =>
        books?.map((b) => (b.id === book.id ? book : b))
      );
      const { currentlyPlaying, setCurrentlyPlaying } = usePlayerStore.getState();
      if (currentlyPlaying?.id === book.id) {
        setCurrentlyPlaying({
          ...currentlyPlaying,
          name: book.title,
          author: { name: book.author ?? '' },
        });
      }
    },
  });

  return mutation;
};
