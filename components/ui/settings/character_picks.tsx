import { useState } from 'react';
import { toast } from 'sonner-native';
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { PlusIcon, UserCircleIcon } from 'phosphor-react-native';
import { useCharacters, useAddCharacter, useDeleteCharacter } from '@/hooks/profile/characters';
import { useBooks } from '@/hooks/books/books';
import { CHARACTER_LIMIT, type CharacterPick } from '@/service/profile';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { fontvariants } from '@/components/style/fonts';

// A stable colour per character, so each card keeps its look
const CARD_COLORS = ['#2D3FFF', '#8B5CF6', '#EC6243', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];
const colorFor = (id: string) =>
  CARD_COLORS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % CARD_COLORS.length];
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

/** Favourite characters: a row of cards, plus an inline form to add one. */
export default function CharacterPicks() {
  const characters = useCharacters();
  const addCharacter = useAddCharacter();
  const deleteCharacter = useDeleteCharacter();
  const { data: books = [] } = useBooks();

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [bookId, setBookId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();

  const list = characters.data ?? [];
  const atLimit = list.length >= CHARACTER_LIMIT;

  const resetForm = () => {
    setAdding(false);
    setName('');
    setBookTitle('');
    setBookId(null);
    setNote('');
    setError(undefined);
  };

  const save = () => {
    if (!name.trim()) return setError('Give the character a name');
    if (!bookTitle.trim()) return setError('Which book are they from?');
    setError(undefined);
    addCharacter.mutate(
      {
        name: name.trim().slice(0, 100),
        book_title: bookTitle.trim().slice(0, 255),
        book_id: bookId,
        note: note.trim() || null,
      },
      {
        onSuccess: resetForm,
        onError: (err) =>
          setError(errorMessage(err, { 400: `You can keep up to ${CHARACTER_LIMIT} characters` })),
      }
    );
  };

  const confirmDelete = (c: CharacterPick) =>
    Alert.alert(`Remove ${c.name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          deleteCharacter.mutate(c.id, {
            onError: (err) =>
              toast.error('Couldn’t remove them', { description: errorMessage(err) }),
          }),
      },
    ]);

  // Library books matching what's typed, to link the character to a real book
  const suggestions = bookTitle.trim()
    ? books
        .filter(
          (b) => b.id !== bookId && b.title.toLowerCase().includes(bookTitle.trim().toLowerCase())
        )
        .slice(0, 4)
    : books.slice(0, 4);

  return (
    <View className="flex flex-col gap-3">
      <View className="flex flex-row items-center justify-between px-1">
        <Text className="font-promptMedium text-xs uppercase tracking-wider text-white/40">
          Character picks {list.length > 0 ? `· ${list.length}/${CHARACTER_LIMIT}` : ''}
        </Text>
        {!adding && !atLimit && (
          <Pressable
            onPress={() => setAdding(true)}
            hitSlop={10}
            className="flex flex-row items-center gap-1">
            <PlusIcon size={14} color="#FFFFFF" weight="bold" />
            <Text className="font-promptRegular text-xs text-white">Add</Text>
          </Pressable>
        )}
      </View>

      {characters.isPending ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : list.length === 0 && !adding ? (
        <Pressable
          onPress={() => setAdding(true)}
          className="flex flex-row items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-4">
          <UserCircleIcon size={22} color="#FFFFFF80" />
          <Text className="flex-1 font-promptLight text-sm text-white/60">
            Add the characters you love: who stayed with you after the last page?
          </Text>
        </Pressable>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10 }}>
          {list.map((c) => (
            <Pressable
              key={c.id}
              onLongPress={() => confirmDelete(c)}
              delayLongPress={300}
              accessibilityHint="Long press to remove"
              className="w-32 gap-2 rounded-xl border border-base-border bg-white/[0.04] p-3">
              <View
                style={{ backgroundColor: colorFor(c.id) }}
                className="h-11 w-11 items-center justify-center rounded-full">
                <Text className="font-promptMedium text-sm text-white">{initials(c.name)}</Text>
              </View>
              <Text className="font-promptMedium text-sm text-white" numberOfLines={1}>
                {c.name}
              </Text>
              <Text className="font-promptLight text-xs text-white/50" numberOfLines={2}>
                {capitalizeFirst(c.book_title)}
              </Text>
              {!!c.note && (
                <Text
                  className="font-promptLight text-[11px] italic text-white/40"
                  numberOfLines={2}>
                  “{c.note}”
                </Text>
              )}
            </Pressable>
          ))}
        </ScrollView>
      )}

      {adding && (
        <View className="flex flex-col gap-3 rounded-xl border border-base-border bg-white/[0.03] p-4">
          <FormInput
            value={name}
            onChangeText={setName}
            placeholder="Character name"
            autoFocus
            maxLength={100}
          />
          <FormInput
            value={bookTitle}
            onChangeText={(t) => {
              setBookTitle(t);
              setBookId(null);
            }}
            placeholder="From which book?"
            maxLength={255}
          />
          {suggestions.length > 0 && !bookId && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6 }}>
              {suggestions.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => {
                    setBookTitle(b.title);
                    setBookId(b.id);
                  }}
                  className="rounded-full bg-white/10 px-3 py-1.5">
                  <Text className="font-promptLight text-xs text-white" numberOfLines={1}>
                    {capitalizeFirst(b.title)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <FormInput
            value={note}
            onChangeText={setNote}
            placeholder="Why them? (optional)"
            maxLength={300}
          />
          {!!error && <Text className="font-promptLight text-xs text-red-400">{error}</Text>}
          <View className="flex flex-row justify-end gap-2">
            <Pressable onPress={resetForm} className="rounded-full bg-white/10 px-4 py-2">
              <Text className="font-promptRegular text-xs text-white">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={save}
              disabled={addCharacter.isPending}
              className="rounded-full bg-white px-4 py-2">
              <Text className="font-promptMedium text-xs text-black">
                {addCharacter.isPending ? 'Saving…' : 'Add character'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

function FormInput(props: React.ComponentProps<typeof TextInput>) {
  return (
    <TextInput
      placeholderTextColor="#FFFFFF50"
      style={{ fontFamily: fontvariants.promptRegular }}
      className="border-b border-b-white/20 py-2 text-sm text-white"
      {...props}
    />
  );
}
