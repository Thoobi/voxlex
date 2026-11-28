import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/service/apiclient';
import { getNotes, createNote, deleteNote, type Note, type NoteInput } from '@/service/notes';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';

const setNotes = (bookId: string, update: (list: Note[]) => Note[]) =>
  queryClient.setQueryData<Note[]>(queryKeys.notes(bookId), (list) => update(list ?? []));

/** A book's notes and saved quotes, newest first. Pass `null` to skip fetching. */
export const useNotes = (bookId: string | null) =>
  useQuery({
    queryKey: queryKeys.notes(bookId ?? ''),
    enabled: !!bookId,
    queryFn: async () => unwrap(await getNotes(bookId!)).notes ?? [],
  });

export const useCreateNote = () =>
  useMutation({
    mutationFn: async ({ bookId, ...input }: NoteInput & { bookId: string }) =>
      unwrap(await createNote(bookId, input)).note,
    onSuccess: (note) => setNotes(note.book_id, (list) => [note, ...list]),
  });

export const useDeleteNote = () =>
  useMutation({
    mutationFn: async (note: Note) => unwrap(await deleteNote(note.id)),
    onSuccess: (_d, note) => setNotes(note.book_id, (list) => list.filter((n) => n.id !== note.id)),
  });
