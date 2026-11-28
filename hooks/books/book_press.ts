import { useCallback } from 'react';
import { toast } from 'sonner-native';
import { useDeleteBook } from '@/hooks/books/delete_book';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import type { Book } from '@/service/book/books';

/**
 * What tapping a book does. Every tap gets a response: ready books open, books still being
 * processed say so (toast), and failed ones explain why and offer to delete the upload.
 */
export const useBookPress = (openBook: (book: Book) => void) => {
  // mutate is stable, so the handler stays the same between renders (book cards are memoized)
  const { mutate: deleteBook } = useDeleteBook();

  return useCallback(
    (book: Book) => {
      const title = capitalizeFirst(book.title);
      if (book.status === 'ready') return openBook(book);

      if (book.status === 'processing') {
        toast('Still processing', {
          description: `“${title}” opens as soon as it’s ready. This page updates on its own.`,
        });
        return;
      }

      // failed: say why, and offer to clear the broken upload
      toast.error(`Couldn’t process “${title}”`, {
        description: book.error || 'Something went wrong reading this file.',
        action: {
          label: 'Delete',
          onClick: () =>
            deleteBook(book.id, {
              onSuccess: () => toast('Upload deleted'),
              onError: (err) =>
                toast.error('Couldn’t delete it', { description: errorMessage(err) }),
            }),
        },
      });
    },
    [openBook, deleteBook]
  );
};
