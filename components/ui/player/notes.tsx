import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { toast } from 'sonner-native';
import { ArrowUpIcon, TrashIcon } from 'phosphor-react-native';
import { NoteInput } from '../custom/note_input';
import { usePlayerStore } from '@/store/player';
import { usePlayerChapter } from '@/hooks/player/chapter_nav';
import { useNotes, useCreateNote, useDeleteNote } from '@/hooks/notes/notes';
import { NOTE_MAX, type Note } from '@/service/notes';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { PanelSheet } from './panel_sheet';
import type { SharedValue } from 'react-native-reanimated';

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

function NoteCard({
  note,
  onOpen,
  onDelete,
  deleting,
}: {
  note: Note;
  onOpen: (note: Note) => void;
  onDelete: (note: Note) => void;
  deleting: boolean;
}) {
  return (
    <Pressable
      onPress={() => onOpen(note)}
      disabled={note.block_index === null}
      accessibilityHint={note.block_index !== null ? 'Opens this passage in Read Along' : undefined}
      className={`flex flex-col gap-3 rounded-2xl bg-white/[0.06] p-4 ${deleting ? 'opacity-40' : ''}`}>
      {!!note.quote && (
        <Text
          className="border-l-2 border-l-[#FFCC00] pl-3 font-instrument text-lg/[26px] text-white"
          numberOfLines={8}>
          “{note.quote}”
        </Text>
      )}
      {!!note.text && <Text className="font-promptLight text-sm text-white/85">{note.text}</Text>}
      <View className="flex flex-row items-center justify-between">
        <Text className="font-promptLight text-xs text-white/40">
          Chapter {note.chapter_index} · {shortDate(note.created_at)}
        </Text>
        <Pressable
          onPress={() => onDelete(note)}
          disabled={deleting}
          hitSlop={12}
          accessibilityLabel="Delete note">
          <TrashIcon color="rgba(255,255,255,0.45)" size={16} />
        </Pressable>
      </View>
    </Pressable>
  );
}

/** Notes and saved quotes for the current book, newest first, with a composer on top. */
export default function Notes({
  open,
  height,
  animatedIndex,
}: {
  open: boolean;
  /** px: the space under the compact player */
  height?: number;
  animatedIndex?: SharedValue<number>;
}) {
  const currentlyPlaying = usePlayerStore((s) => s.currentlyPlaying);
  const setIsNotes = usePlayerStore((s) => s.setIsNotes);
  const setIsReadAlong = usePlayerStore((s) => s.setIsReadAlong);
  const { goToBlock } = usePlayerChapter();

  const notes = useNotes(currentlyPlaying?.id ?? null);
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();
  const [draft, setDraft] = useState('');

  const canAdd = !!draft.trim() && !!currentlyPlaying && !createNote.isPending;

  const addNote = () => {
    if (!canAdd) return;
    createNote.mutate(
      {
        bookId: currentlyPlaying.id,
        chapter_index: currentlyPlaying.chapterIndex,
        text: draft.trim(),
      },
      {
        onSuccess: () => setDraft(''),
        onError: (err) => toast.error('Couldn’t save the note', { description: errorMessage(err) }),
      }
    );
  };

  const removeNote = (note: Note) =>
    deleteNote.mutate(note, {
      onError: (err) => toast.error('Couldn’t delete the note', { description: errorMessage(err) }),
    });

  // A saved quote opens Read Along at its paragraph
  const openNote = (note: Note) => {
    if (note.block_index === null) return;
    goToBlock(note.chapter_index, note.block_index);
    setIsNotes(false);
    setIsReadAlong(true);
  };

  return (
    <PanelSheet
      title="Notes"
      open={open}
      height={height}
      animatedIndex={animatedIndex}
      subtitle={currentlyPlaying ? capitalizeFirst(currentlyPlaying.name) : undefined}
      onClose={() => setIsNotes(false)}>
      <View className="flex flex-row items-end gap-3 border-b border-b-white/10">
        <View className="flex-1">
          <NoteInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`A thought on chapter ${currentlyPlaying?.chapterIndex ?? ''}…`}
            multiline
            maxLength={NOTE_MAX}
          />
        </View>
        <Pressable
          onPress={addNote}
          disabled={!canAdd}
          accessibilityLabel="Add note"
          className={`mb-3 rounded-full p-2 ${canAdd ? 'bg-[#FFCC00]' : 'bg-white/10'}`}>
          {createNote.isPending ? (
            <ActivityIndicator color="#0a0a0a" size="small" />
          ) : (
            <ArrowUpIcon color={canAdd ? '#0a0a0a' : '#FFFFFF66'} size={18} weight="bold" />
          )}
        </Pressable>
      </View>

      {notes.isPending ? (
        <ActivityIndicator color="#FFFFFF" className="py-10" />
      ) : notes.isError ? (
        <View className="flex flex-col items-start gap-2 py-6">
          <Text className="font-promptLight text-sm text-red-400">{errorMessage(notes.error)}</Text>
          <Pressable onPress={() => notes.refetch()} hitSlop={12}>
            <Text className="font-promptLight text-sm text-white underline">Try again</Text>
          </Pressable>
        </View>
      ) : notes.data.length ? (
        notes.data.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            onOpen={openNote}
            onDelete={removeNote}
            deleting={deleteNote.isPending && deleteNote.variables?.id === note.id}
          />
        ))
      ) : (
        <Text className="py-6 text-center font-promptLight text-sm text-white/50">
          No notes yet. Long-press a paragraph in Read Along to save it here.
        </Text>
      )}
    </PanelSheet>
  );
}
