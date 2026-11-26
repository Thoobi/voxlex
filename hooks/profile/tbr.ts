import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import {
  getTbr,
  createTbrItem,
  updateTbrItem,
  deleteTbrItem,
  type TbrInput,
  type TbrItem,
} from '@/service/profile';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { useIsAuthenticated } from '@/store/session';

const setList = (update: (list: TbrItem[]) => TbrItem[]) =>
  queryClient.setQueryData<TbrItem[]>(queryKeys.tbr, (list) => update(list ?? []));

/** To-be-read list: library books and books the user doesn't have yet. */
export const useTbr = () => {
  const isAuthenticated = useIsAuthenticated();
  return useQuery({
    queryKey: queryKeys.tbr,
    enabled: isAuthenticated === true,
    queryFn: async () => unwrap(await getTbr()).items ?? [],
  });
};

/** With book_id the title/author/cover default from the book. 409 = already on the list. */
export const useAddToTbr = () =>
  useMutation({
    mutationFn: async (input: TbrInput) => unwrap(await createTbrItem(input)).item,
    onSuccess: (item) => setList((list) => [...list, item]),
  });

export const useUpdateTbrItem = () =>
  useMutation({
    mutationFn: async ({ id, ...input }: TbrInput & { id: string }) =>
      unwrap(await updateTbrItem(id, input)).item,
    onSuccess: (item) => setList((list) => list.map((i) => (i.id === item.id ? item : i))),
  });

/** Optimistic: the item disappears right away and comes back if the server refuses. */
export const useRemoveFromTbr = () =>
  useMutation({
    mutationFn: async (id: string) => unwrap(await deleteTbrItem(id)),
    onMutate: (id) => {
      const previous = queryClient.getQueryData<TbrItem[]>(queryKeys.tbr);
      setList((list) => list.filter((i) => i.id !== id));
      return { previous };
    },
    onError: (_e, _id, context) =>
      context?.previous && queryClient.setQueryData(queryKeys.tbr, context.previous),
  });
