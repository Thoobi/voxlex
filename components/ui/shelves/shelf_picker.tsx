import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  BackHandler,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Portal } from '@gorhom/portal';
import { APP_PORTAL_HOST } from '@/constant';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon, PlusIcon } from 'phosphor-react-native';
import ShelfEditor from '@/components/ui/shelves/shelf_editor';
import { useShelves, useSetBookShelves } from '@/hooks/shelves/shelves';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import type { Book } from '@/service/book/books';

/** Choose which shelves a book is on (several allowed), or make a new shelf on the spot. */
export default function ShelfPicker({ book, onClose }: { book: Book; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const shelves = useShelves();
  const setBookShelves = useSetBookShelves();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(book.shelf_ids ?? []));
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!creating) onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose, creating]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const list = shelves.data ?? [];

  const save = () => {
    setError(undefined);
    // Keep the shelves' own order
    const shelfIds = list.map((s) => s.id).filter((id) => selected.has(id));
    setBookShelves.mutate(
      { bookId: book.id, shelfIds },
      { onSuccess: onClose, onError: (err) => setError(errorMessage(err)) }
    );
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
          entering={SlideInDown.duration(220)}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            maxHeight: height * 0.75,
            paddingBottom: insets.bottom + 16,
          }}
          className="flex flex-col gap-4 rounded-t-3xl border border-base-border bg-[#141414] px-5 pt-5">
          <View>
            <Text className="font-promptMedium text-base text-white">Add to shelves</Text>
            <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
              {capitalizeFirst(book.title)}
            </Text>
          </View>

          {shelves.isPending ? (
            <ActivityIndicator color="#FFFFFF" className="py-6" />
          ) : (
            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 4 }}>
              {list.map((shelf) => {
                const on = selected.has(shelf.id);
                return (
                  <Pressable
                    key={shelf.id}
                    onPress={() => toggle(shelf.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    className={`flex flex-row items-center gap-3 rounded-xl px-3 py-3 ${on ? 'bg-white/10' : ''}`}>
                    <View
                      style={{ backgroundColor: `${shelf.color ?? '#64748B'}40` }}
                      className="h-9 w-9 items-center justify-center rounded-lg">
                      <Text className="text-base">{shelf.emoji ?? '📚'}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="font-promptRegular text-sm text-white" numberOfLines={1}>
                        {shelf.name}
                      </Text>
                      <Text className="font-promptLight text-xs text-white/40">
                        {shelf.book_count} {shelf.book_count === 1 ? 'book' : 'books'}
                      </Text>
                    </View>
                    <View
                      className={`h-6 w-6 items-center justify-center rounded-full border ${
                        on ? 'border-white bg-white' : 'border-white/30'
                      }`}>
                      {on && <CheckIcon size={14} color="#000" weight="bold" />}
                    </View>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setCreating(true)}
                className="flex flex-row items-center gap-3 rounded-xl px-3 py-3">
                <View className="h-9 w-9 items-center justify-center rounded-lg border border-dashed border-white/30">
                  <PlusIcon size={16} color="#FFFFFF" />
                </View>
                <Text className="font-promptRegular text-sm text-white">New shelf</Text>
              </Pressable>
            </ScrollView>
          )}

          {!!error && <Text className="font-promptLight text-xs text-red-400">{error}</Text>}

          <Pressable
            onPress={save}
            disabled={setBookShelves.isPending || shelves.isPending}
            className="items-center rounded-lg bg-primary-6 py-3.5">
            <Text className="font-promptMedium text-sm text-white">
              {setBookShelves.isPending ? 'Saving…' : 'Done'}
            </Text>
          </Pressable>
        </Animated.View>
      </Animated.View>

      {creating && (
        <ShelfEditor
          existingNames={list.map((s) => s.name)}
          onClose={() => setCreating(false)}
          // A shelf made from here is for this book: tick it
          onSaved={(shelf) => setSelected((prev) => new Set(prev).add(shelf.id))}
        />
      )}
    </Portal>
  );
}
