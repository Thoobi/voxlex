import { useEffect, useState } from 'react';
import { toast } from 'sonner-native';
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  BackHandler,
  useWindowDimensions,
} from 'react-native';
import { Portal } from '@gorhom/portal';
import { APP_PORTAL_HOST } from '@/constant';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PencilSimpleIcon, TrashIcon, BooksIcon } from 'phosphor-react-native';
import BookCard, { type CardRect } from '@/components/ui/dashboard/book_card';
import { useDeleteBook } from '@/hooks/books/delete_book';
import { useUpdateBook } from '@/hooks/books/update_book';
import { capitalizeFirst, displayAuthor, titleMissing } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { fontvariants } from '@/components/style/fonts';
import type { Book } from '@/service/book/books';

const MENU_WIDTH = 230;
const MENU_GAP = 14;
// Room needed below the card for the menu / delete confirmation before flipping above it
const MENU_SPACE = 200;
const LIFT_SCALE = 1.06;
const WIGGLE_DEG = 2.2;
const OPEN = { duration: 200, easing: Easing.out(Easing.cubic) };

type Mode = 'menu' | 'confirm-delete' | 'edit';

interface BookActionsOverlayProps {
  book: Book;
  /** Where the card sits on screen; the lifted copy starts exactly there. */
  rect: CardRect;
  onClose: () => void;
  /** "Add to shelf": the overlay closes, then the parent opens the shelf picker */
  onAddToShelf?: (book: Book) => void;
}

/**
 * Long-press menu for a book: the card lifts out of the grid and wiggles (like iOS edit mode)
 * over a dimmed screen, with Edit / Delete next to it. Delete asks to confirm inline; Edit
 * swaps the menu for title/author fields.
 */
export default function BookActionsOverlay({
  book,
  rect,
  onClose,
  onAddToShelf,
}: BookActionsOverlayProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const deleteBook = useDeleteBook();
  const updateBook = useUpdateBook();

  const [mode, setMode] = useState<Mode>('menu');
  // Prefill only real values, not placeholders like "Untitled" or "Unknown Author"
  const [title, setTitle] = useState(titleMissing(book.title) ? '' : book.title);
  const [author, setAuthor] = useState(displayAuthor(book.author) ?? '');
  const [error, setError] = useState<string>();

  const progress = useSharedValue(0);
  const wiggle = useSharedValue(0);
  // 0 → 1 when deleting: the lifted card shrinks and fades away
  const vanish = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, OPEN));
    // Start wiggling once lifted: a quick back-and-forth that repeats until closed
    wiggle.set(
      withDelay(
        OPEN.duration,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 90, easing: Easing.inOut(Easing.quad) }),
            withTiming(-1, { duration: 180, easing: Easing.inOut(Easing.quad) }),
            withTiming(0, { duration: 90, easing: Easing.inOut(Easing.quad) })
          ),
          -1
        )
      )
    );
    return () => cancelAnimation(wiggle);
  }, [progress, wiggle]);

  const close = (then: () => void = onClose) => {
    cancelAnimation(wiggle);
    wiggle.set(withTiming(0, { duration: 100 }));
    progress.set(
      withTiming(0, { duration: 160, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) runOnJS(then)();
      })
    );
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: 1 - vanish.get(),
    transform: [
      {
        scale:
          interpolate(progress.get(), [0, 1], [1, LIFT_SCALE]) *
          interpolate(vanish.get(), [0, 1], [1, 0.2]),
      },
      { rotate: `${wiggle.get() * WIGGLE_DEG + vanish.get() * 12}deg` },
    ],
  }));
  const menuStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.92, 1]) }],
  }));

  // Menu below the card if there's room, otherwise above; kept inside the screen horizontally
  const bottomLimit = screenHeight - insets.bottom - 16;
  const showBelow = rect.y + rect.height + MENU_GAP + MENU_SPACE <= bottomLimit;
  const menuLeft = Math.min(Math.max(16, rect.x), screenWidth - MENU_WIDTH - 16);
  const menuPosition = showBelow
    ? { top: rect.y + rect.height * LIFT_SCALE + MENU_GAP }
    : { bottom: screenHeight - rect.y + MENU_GAP };

  const displayTitle = capitalizeFirst(book.title);

  const confirmDelete = () => {
    setError(undefined);
    // The card leaves the grid right away (optimistic) and the overlay closes with it. If the
    // server refuses, the card comes back and we say why.
    deleteBook.mutate(book.id, {
      onSuccess: () => toast(`Deleted “${displayTitle}”`),
      onError: (err) =>
        toast.error(`Couldn’t delete “${displayTitle}”`, { description: errorMessage(err) }),
    });
    // The lifted card spins down to nothing, then the overlay fades out
    cancelAnimation(wiggle);
    vanish.set(withTiming(1, { duration: 240, easing: Easing.in(Easing.cubic) }));
    setTimeout(() => close(), 120);
  };

  const saveEdit = () => {
    const nextTitle = title.trim();
    const nextAuthor = author.trim();
    if (!nextTitle) return setError('Title can’t be empty');
    const changes = {
      ...(nextTitle !== book.title && { title: nextTitle.slice(0, 255) }),
      ...(nextAuthor && nextAuthor !== (book.author ?? '') && { author: nextAuthor.slice(0, 255) }),
    };
    if (Object.keys(changes).length === 0) return close();
    setError(undefined);
    updateBook.mutate(
      { bookId: book.id, ...changes },
      { onSuccess: () => close(), onError: (err) => setError(errorMessage(err)) }
    );
  };

  return (
    <Portal hostName={APP_PORTAL_HOST}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.82)' }]}
            onPress={() => close()}
            accessibilityLabel="Close"
          />
        </Animated.View>

        {/* The lifted, wiggling card. While editing it steps aside for the form. */}
        {mode !== 'edit' && (
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', left: rect.x, top: rect.y }, cardStyle]}>
            <BookCard book={book} width={rect.width} />
          </Animated.View>
        )}

        <Animated.View
          style={[
            {
              position: 'absolute',
              width: mode === 'edit' ? screenWidth - 40 : MENU_WIDTH,
              ...(mode === 'edit'
                ? { left: 20, top: insets.top + 72 }
                : { left: menuLeft, ...menuPosition }),
            },
            menuStyle,
          ]}
          className="overflow-hidden rounded-2xl border border-base-border bg-[#161616]">
          {mode === 'menu' && (
            <>
              {onAddToShelf && (
                <>
                  <MenuRow
                    icon="shelf"
                    label="Add to shelf"
                    onPress={() =>
                      close(() => {
                        onClose();
                        onAddToShelf(book);
                      })
                    }
                  />
                  <View className="h-px bg-base-border" />
                </>
              )}
              <MenuRow icon="edit" label="Edit details" onPress={() => setMode('edit')} />
              <View className="h-px bg-base-border" />
              <MenuRow
                icon="delete"
                label="Delete book"
                destructive
                onPress={() => setMode('confirm-delete')}
              />
            </>
          )}

          {mode === 'confirm-delete' && (
            <View className="flex flex-col gap-3 p-4">
              <Text className="font-promptMedium text-sm text-white" numberOfLines={2}>
                Delete “{displayTitle}”?
              </Text>
              <Text className="font-promptLight text-xs leading-5 text-white/60">
                Its chapters and files are removed for good. This can’t be undone.
              </Text>
              <View className="flex flex-row gap-2 pt-1">
                <Pressable
                  onPress={() => setMode('menu')}
                  className="flex-1 items-center rounded-lg bg-white/10 py-2.5">
                  <Text className="font-promptRegular text-sm text-white">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={confirmDelete}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${displayTitle}`}
                  className="flex-1 items-center rounded-lg bg-red-500 py-2.5">
                  <Text className="font-promptMedium text-sm text-white">Delete</Text>
                </Pressable>
              </View>
            </View>
          )}

          {mode === 'edit' && (
            <View className="flex flex-col gap-4 p-5">
              <Text className="font-promptMedium text-base text-white">Edit details</Text>
              <Field label="Title" value={title} onChangeText={setTitle} autoFocus />
              <Field label="Author" value={author} onChangeText={setAuthor} />
              <Text className="font-promptLight text-xs text-white/40">
                Fix a title or author that came out wrong from the file.
              </Text>
              <View className="flex flex-row gap-2">
                <Pressable
                  onPress={() => close()}
                  className="flex-1 items-center rounded-lg bg-white/10 py-3">
                  <Text className="font-promptRegular text-sm text-white">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={saveEdit}
                  disabled={updateBook.isPending}
                  className="flex-1 items-center rounded-lg bg-primary-6 py-3">
                  {updateBook.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="font-promptMedium text-sm text-white">Save</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

          {!!error && (
            <Text className="px-4 pb-3 font-promptLight text-xs text-red-400">{error}</Text>
          )}
        </Animated.View>
      </View>
    </Portal>
  );
}

function MenuRow({
  icon,
  label,
  destructive,
  onPress,
}: {
  icon: 'edit' | 'delete' | 'shelf';
  label: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  const color = destructive ? '#F87171' : '#FFFFFF';
  const RowIcon = { edit: PencilSimpleIcon, delete: TrashIcon, shelf: BooksIcon }[icon];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      android_ripple={{ color: 'rgba(255, 255, 255, 0.08)' }}
      className="flex flex-row items-center justify-between px-4 py-3.5">
      <Text className={`font-promptRegular text-sm ${destructive ? 'text-red-400' : 'text-white'}`}>
        {label}
      </Text>
      <RowIcon size={18} color={color} />
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  autoFocus,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <View className="flex flex-col gap-1">
      <Text className="font-promptLight text-xs text-white/50">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        maxLength={255}
        placeholder={label}
        placeholderTextColor="#FFFFFF40"
        style={{ fontFamily: fontvariants.promptRegular }}
        className="border-b border-b-white/20 py-2 text-base text-white"
      />
    </View>
  );
}
