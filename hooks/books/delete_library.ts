import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { deleteLibrary } from '@/service/book/books';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { usePlayerStore } from '@/store/player';

/** Deletes every book and chapter (and their files). Clears the player and cached chapters. */
export const useDeleteLibrary = () => {
  const mutation = useMutation({
    mutationFn: async () => unwrap(await deleteLibrary()),
    onSuccess: () => {
      usePlayerStore.getState().clearCurrentlyPlaying();
      // ['books'] also covers every ['books', id, 'chapters', …] entry
      queryClient.removeQueries({ queryKey: queryKeys.books });
      queryClient.invalidateQueries({ queryKey: queryKeys.books });
    },
  });

  return mutation;
};
