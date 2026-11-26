import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import {
  getCharacters,
  createCharacter,
  updateCharacter,
  deleteCharacter,
  type CharacterInput,
  type CharacterPick,
} from '@/service/profile';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';
import { useIsAuthenticated } from '@/store/session';

const setList = (update: (list: CharacterPick[]) => CharacterPick[]) =>
  queryClient.setQueryData<CharacterPick[]>(queryKeys.characters, (list) => update(list ?? []));

/** The user's favourite characters, in their order. */
export const useCharacters = () => {
  const isAuthenticated = useIsAuthenticated();
  return useQuery({
    queryKey: queryKeys.characters,
    enabled: isAuthenticated === true,
    queryFn: async () => unwrap(await getCharacters()).characters ?? [],
  });
};

/** 400 past 20 picks, or a bad book_id; 404 if book_id isn't the user's. */
export const useAddCharacter = () =>
  useMutation({
    mutationFn: async (input: CharacterInput) => unwrap(await createCharacter(input)).character,
    onSuccess: (character) => setList((list) => [...list, character]),
  });

export const useUpdateCharacter = () =>
  useMutation({
    mutationFn: async ({ id, ...input }: Partial<CharacterInput> & { id: string }) =>
      unwrap(await updateCharacter(id, input)).character,
    onSuccess: (character) =>
      setList((list) => list.map((c) => (c.id === character.id ? character : c))),
  });

/** Optimistic: the pick disappears right away and comes back if the server refuses. */
export const useDeleteCharacter = () =>
  useMutation({
    mutationFn: async (id: string) => unwrap(await deleteCharacter(id)),
    onMutate: (id) => {
      const previous = queryClient.getQueryData<CharacterPick[]>(queryKeys.characters);
      setList((list) => list.filter((c) => c.id !== id));
      return { previous };
    },
    onError: (_e, _id, context) =>
      context?.previous && queryClient.setQueryData(queryKeys.characters, context.previous),
  });
