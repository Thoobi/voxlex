import { useState } from 'react';
import { useSheetItem } from '@/hooks/ui/sheet_item';
import { toast } from 'sonner-native';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { LinearTransition, ZoomOut } from 'react-native-reanimated';
import { ArrowLeftIcon, PencilSimpleIcon, TrashIcon } from 'phosphor-react-native';
import BookCard from '@/components/ui/dashboard/book_card';
import BookDetailsSheet from '@/components/ui/dashboard/book_details_sheet';
import ShelfEditor from '@/components/ui/shelves/shelf_editor';
import {
  useShelves,
  useShelfBooks,
  useDeleteShelf,
  useRemoveBookFromShelf,
} from '@/hooks/shelves/shelves';
import { capitalizeFirst } from '@/lib/book_text';
import { useBookPress } from '@/hooks/books/book_press';
import { errorMessage } from '@/lib/errors';
import type { Book } from '@/service/book/books';

const H_PADDING = 16;
const COLUMNS = 3;
const GAP = 12;

/** One shelf: its books (3 across), rename/delete, and long-press a book to take it off. */
export default function ShelfScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const shelves = useShelves();
  const shelf = shelves.data?.find((s) => s.id === id);
  const books = useShelfBooks(id ?? null);
  const deleteShelf = useDeleteShelf();
  const removeBook = useRemoveBookFromShelf();
  const [editing, setEditing] = useState(false);
  // The book in the details sheet (kept while it slides closed) and whether it's open
  const [selectedBook, detailsOpen, setSelectedBook] = useSheetItem<Book>();
  const handleBookPress = useBookPress(setSelectedBook);

  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - H_PADDING * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const confirmDelete = () =>
    shelf &&
    Alert.alert(
      `Delete “${shelf.name}”?`,
      'The shelf goes away. Your books stay in your library.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete shelf',
          style: 'destructive',
          onPress: () =>
            deleteShelf.mutate(shelf.id, {
              onSuccess: () => router.back(),
              onError: (err) =>
                toast.error('Couldn’t delete the shelf', { description: errorMessage(err) }),
            }),
        },
      ]
    );

  const confirmRemove = (book: Book) =>
    shelf &&
    Alert.alert(
      `Take “${capitalizeFirst(book.title)}” off ${shelf.name}?`,
      'It stays in your library.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            removeBook.mutate(
              { shelfId: shelf.id, bookId: book.id },
              {
                onSuccess: () => toast(`Removed from ${shelf.name}`),
                onError: (err) =>
                  toast.error('Couldn’t remove it', { description: errorMessage(err) }),
              }
            ),
        },
      ]
    );

  const tint = shelf?.color ?? '#64748B';
  const list = books.data ?? [];

  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />
      <View className="flex flex-row items-center gap-3 px-4 py-3">
        <Pressable onPress={() => router.back()} hitSlop={16} accessibilityLabel="Back">
          <ArrowLeftIcon color="#FFFFFF" size={24} />
        </Pressable>
        <View className="flex-1" />
        {shelf && (
          <>
            <Pressable
              onPress={() => setEditing(true)}
              hitSlop={12}
              accessibilityLabel="Edit shelf">
              <PencilSimpleIcon color="#FFFFFF" size={20} />
            </Pressable>
            <Pressable onPress={confirmDelete} hitSlop={12} accessibilityLabel="Delete shelf">
              <TrashIcon color="#F87171" size={20} />
            </Pressable>
          </>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: H_PADDING, paddingBottom: 40, gap: 20 }}>
        {/* Header tinted with the shelf's colour */}
        <View
          style={{ backgroundColor: `${tint}26`, borderColor: `${tint}55` }}
          className="flex flex-row items-center gap-4 rounded-2xl border p-4">
          <View
            style={{ backgroundColor: `${tint}40` }}
            className="h-14 w-14 items-center justify-center rounded-xl">
            <Text className="text-3xl">{shelf?.emoji ?? '📚'}</Text>
          </View>
          <View className="flex-1">
            <Text className="font-promptMedium text-xl text-white" numberOfLines={2}>
              {shelf?.name ?? ''}
            </Text>
            <Text className="font-promptLight text-sm text-white/60">
              {shelf ? `${shelf.book_count} ${shelf.book_count === 1 ? 'book' : 'books'}` : ''}
            </Text>
          </View>
        </View>

        {books.isPending ? (
          <ActivityIndicator color="#FFFFFF" className="py-10" />
        ) : books.isError ? (
          <Text className="font-promptLight text-sm text-red-400">{errorMessage(books.error)}</Text>
        ) : list.length === 0 ? (
          <Text className="font-promptLight text-sm text-white/50">
            No books here yet. On the home screen, long-press a book and choose “Add to shelf”.
          </Text>
        ) : (
          <View className="flex flex-row flex-wrap" style={{ columnGap: GAP, rowGap: 20 }}>
            {list.map((book) => (
              <Animated.View
                key={book.id}
                exiting={ZoomOut.duration(220)}
                layout={LinearTransition.duration(240)}>
                <BookCard
                  book={book}
                  width={cardWidth}
                  onPress={handleBookPress}
                  onLongPress={(b) => confirmRemove(b)}
                />
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      {editing && shelf && (
        <ShelfEditor
          shelf={shelf}
          existingNames={(shelves.data ?? []).filter((s) => s.id !== shelf.id).map((s) => s.name)}
          onClose={() => setEditing(false)}
        />
      )}
      {selectedBook && (
        <BookDetailsSheet
          book={selectedBook}
          open={detailsOpen}
          onClose={() => setSelectedBook(null)}
          onStartReading={(book, chapterIndex) => {
            setSelectedBook(null);
            router.push({
              pathname: '/reader/[id]',
              params: { id: book.id, chapter: chapterIndex },
            });
          }}
        />
      )}
    </View>
  );
}
