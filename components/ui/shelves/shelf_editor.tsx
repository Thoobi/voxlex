import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  BackHandler,
  ScrollView,
} from 'react-native';
import { Portal } from '@gorhom/portal';
import { APP_PORTAL_HOST } from '@/constant';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCreateShelf, useUpdateShelf } from '@/hooks/shelves/shelves';
import { SHELF_NAME_MAX, type Shelf } from '@/service/shelves';
import { errorMessage } from '@/lib/errors';
import { fontvariants } from '@/components/style/fonts';

/** Starter categories: tap to fill name + emoji. */
export const SHELF_SUGGESTIONS = [
  { name: 'Tech', emoji: '💻' },
  { name: 'Music', emoji: '🎵' },
  { name: 'History', emoji: '🏛️' },
  { name: 'Fiction', emoji: '📖' },
  { name: 'Self-help', emoji: '🌱' },
  { name: 'Science', emoji: '🔬' },
  { name: 'Business', emoji: '💼' },
  { name: 'Philosophy', emoji: '🧠' },
];
const EMOJIS = ['📚', '💻', '🎵', '🏛️', '📖', '🌱', '🔬', '💼', '🧠', '❤️', '🌍', '🎨', '⚡', '🍳'];
export const SHELF_COLORS = [
  '#2D3FFF',
  '#8B5CF6',
  '#EC4899',
  '#EC6243',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#64748B',
];

interface ShelfEditorProps {
  /** Edit this shelf; omit to create a new one */
  shelf?: Shelf;
  /** Hide suggestions for names that already exist */
  existingNames?: string[];
  onClose: () => void;
  onSaved?: (shelf: Shelf) => void;
}

/** Create or rename a shelf: name, emoji and colour, in a card over a dimmed screen. */
export default function ShelfEditor({
  shelf,
  existingNames = [],
  onClose,
  onSaved,
}: ShelfEditorProps) {
  const insets = useSafeAreaInsets();
  const createShelf = useCreateShelf();
  const updateShelf = useUpdateShelf();
  const [name, setName] = useState(shelf?.name ?? '');
  const [emoji, setEmoji] = useState<string | null>(shelf?.emoji ?? '📚');
  const [color, setColor] = useState<string | null>(shelf?.color ?? SHELF_COLORS[0]);
  const [error, setError] = useState<string>();
  const busy = createShelf.isPending || updateShelf.isPending;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const taken = new Set(existingNames.map((n) => n.toLowerCase()));
  const suggestions = SHELF_SUGGESTIONS.filter((s) => !taken.has(s.name.toLowerCase()));

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return setError('Give the shelf a name');
    setError(undefined);
    const callbacks = {
      onSuccess: (saved: Shelf) => {
        onSaved?.(saved);
        onClose();
      },
      onError: (err: Error) =>
        setError(errorMessage(err, { 409: `You already have a shelf called “${trimmed}”` })),
    };
    if (shelf) updateShelf.mutate({ id: shelf.id, name: trimmed, emoji, color }, callbacks);
    else createShelf.mutate({ name: trimmed, emoji, color }, callbacks);
  };

  return (
    <Portal hostName={APP_PORTAL_HOST}>
      <Animated.View
        entering={FadeIn.duration(150)}
        exiting={FadeOut.duration(120)}
        style={StyleSheet.absoluteFill}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.8)' }]}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <Animated.View
          entering={ZoomIn.duration(180)}
          style={{ position: 'absolute', left: 20, right: 20, top: insets.top + 64 }}
          className="flex flex-col gap-4 rounded-2xl border border-base-border bg-[#161616] p-5">
          <Text className="font-promptMedium text-base text-white">
            {shelf ? 'Edit shelf' : 'New shelf'}
          </Text>

          <View className="flex flex-row items-center gap-3">
            <View
              style={{ backgroundColor: `${color ?? '#64748B'}33` }}
              className="h-12 w-12 items-center justify-center rounded-xl">
              <Text className="text-2xl">{emoji ?? '📚'}</Text>
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={SHELF_NAME_MAX}
              placeholder="Shelf name (e.g. Tech)"
              placeholderTextColor="#FFFFFF50"
              onSubmitEditing={save}
              returnKeyType="done"
              style={{ fontFamily: fontvariants.promptRegular }}
              className="flex-1 border-b border-b-white/20 py-2 text-base text-white"
            />
          </View>

          {!shelf && suggestions.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6 }}>
              {suggestions.map((s) => (
                <Pressable
                  key={s.name}
                  onPress={() => {
                    setName(s.name);
                    setEmoji(s.emoji);
                  }}
                  className="flex flex-row items-center gap-1 rounded-full bg-white/10 px-3 py-1.5">
                  <Text className="text-xs">{s.emoji}</Text>
                  <Text className="font-promptLight text-xs text-white">{s.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 4 }}>
            {EMOJIS.map((e) => (
              <Pressable
                key={e}
                onPress={() => setEmoji(e)}
                accessibilityLabel={`Emoji ${e}`}
                className={`h-10 w-10 items-center justify-center rounded-lg ${emoji === e ? 'bg-white/20' : ''}`}>
                <Text className="text-xl">{e}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View className="flex flex-row flex-wrap gap-2.5">
            {SHELF_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                accessibilityLabel={`Colour ${c}`}
                style={{ backgroundColor: c }}
                className={`h-7 w-7 rounded-full ${color === c ? 'border-2 border-white' : ''}`}
              />
            ))}
          </View>

          {!!error && <Text className="font-promptLight text-xs text-red-400">{error}</Text>}

          <View className="flex flex-row gap-2">
            <Pressable
              onPress={onClose}
              className="flex-1 items-center rounded-lg bg-white/10 py-3">
              <Text className="font-promptRegular text-sm text-white">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={save}
              disabled={busy}
              className="flex-1 items-center rounded-lg bg-primary-6 py-3">
              <Text className="font-promptMedium text-sm text-white">
                {busy ? 'Saving…' : shelf ? 'Save' : 'Create shelf'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Portal>
  );
}
