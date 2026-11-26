import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import {
  getShelves,
  getShelfBooks,
  createShelf,
  updateShelf,
  deleteShelf,
  removeBookFromShelf,
  setBookShelves,
  type Shelf,
  type ShelfInput,
} from '@/service/shelves';
import type { Book } from '@/service/book/books';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { useIsAuthenticated } from '@/store/session';

const setShelves = (update: (list: Shelf[]) => Shelf[]) =>
  queryClient.setQueryData<Shelf[]>(queryKeys.shelves, (list) => update(list ?? []));
const replaceShelf = (shelf: Shelf) =>
  setShelves((list) => list.map((s) => (s.id === shelf.id ? shelf : s)));

export const useShelves = () => {
  const isAuthenticated = useIsAuthenticated();
  return useQuery({
    queryKey: queryKeys.shelves,
    enabled: isAuthenticated === true,
    queryFn: async () => unwrap(await getShelves()).shelves ?? [],
  });
};

/** Books on one shelf, newest added first. */
export const useShelfBooks = (shelfId: string | null) =>
  useQuery({
    queryKey: queryKeys.shelfBooks(shelfId ?? ''),
    enabled: !!shelfId,
    queryFn: async () => unwrap(await getShelfBooks(shelfId!)).books ?? [],
  });

/** 409 = a shelf with that name already exists (ignoring case). */
export const useCreateShelf = () =>
  useMutation({
    mutationFn: async (input: ShelfInput & { name: string }) =>
      unwrap(await createShelf(input)).shelf,
    onSuccess: (shelf) => setShelves((list) => [...list, shelf]),
  });

export const useUpdateShelf = () =>
  useMutation({
    mutationFn: async ({ id, ...input }: ShelfInput & { id: string }) =>
      unwrap(await updateShelf(id, input)).shelf,
    onSuccess: replaceShelf,
  });

/** Deletes the shelf only; books stay in the library (their shelf_ids are refreshed). */
export const useDeleteShelf = () =>
  useMutation({
    mutationFn: async (id: string) => unwrap(await deleteShelf(id)),
    onSuccess: (_d, id) => {
      setShelves((list) => list.filter((s) => s.id !== id));
      queryClient.removeQueries({ queryKey: queryKeys.shelfBooks(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.books, exact: true });
    },
  });

export const useRemoveBookFromShelf = () =>
  useMutation({
    mutationFn: async ({ shelfId, bookId }: { shelfId: string; bookId: string }) =>
      unwrap(await removeBookFromShelf(shelfId, bookId)).shelf,
    onSuccess: (shelf, { bookId }) => {
      replaceShelf(shelf);
      queryClient.setQueryData<Book[]>(queryKeys.shelfBooks(shelf.id), (books) =>
        books?.filter((b) => b.id !== bookId)
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.books, exact: true });
    },
  });

/** Sets exactly which shelves a book is on (one call from the shelf picker). */
export const useSetBookShelves = () =>
  useMutation({
    mutationFn: async ({ bookId, shelfIds }: { bookId: string; shelfIds: string[] }) =>
      unwrap(await setBookShelves(bookId, shelfIds)).book,
    onSuccess: (book) => {
      queryClient.setQueryData<Book[]>(queryKeys.books, (books) =>
        books?.map((b) => (b.id === book.id ? { ...b, shelf_ids: book.shelf_ids } : b))
      );
      // Counts, covers and per-shelf lists changed
      queryClient.invalidateQueries({ queryKey: queryKeys.shelves });
    },
  });
