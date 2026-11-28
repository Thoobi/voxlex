import { useState } from 'react';
import { useSheetItem } from '@/hooks/ui/sheet_item';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { PlusIcon } from 'phosphor-react-native';
import TbrSection from '@/components/ui/shelves/tbr_section';
import ShelfCard from '@/components/ui/shelves/shelf_card';
import ShelfEditor from '@/components/ui/shelves/shelf_editor';
import BookDetailsSheet from '@/components/ui/dashboard/book_details_sheet';
import { useShelves } from '@/hooks/shelves/shelves';
import { useTbr } from '@/hooks/profile/tbr';
import { useBooks } from '@/hooks/books/books';
import { usePlayerStore } from '@/store/player';
import { PLAYER_COLLAPSED_HEIGHT } from '@/constant';
import { TAB_BAR_HEIGHT } from '@/components/ui/custom/tab_bar';
import { errorMessage } from '@/lib/errors';
import type { Book } from '@/service/book/books';

const H_PADDING = 20;
const GAP = 12;

export default function Shelves() {
  const router = useRouter();
  const shelves = useShelves();
  const tbr = useTbr();
  const { data: books = [] } = useBooks();
  const [creating, setCreating] = useState(false);
  // The book in the details sheet (kept while it slides closed) and whether it's open
  const [selectedBook, detailsOpen, setSelectedBook] = useSheetItem<Book>();
  const [pulling, setPulling] = useState(false);

  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - H_PADDING * 2 - GAP) / 2);
  const hasBook = usePlayerStore((s) => s.currentlyPlaying !== null);
  const bottomSpace = (hasBook ? PLAYER_COLLAPSED_HEIGHT : TAB_BAR_HEIGHT) + 24;

  const list = shelves.data ?? [];

  const onRefresh = async () => {
    setPulling(true);
    await Promise.all([shelves.refetch(), tbr.refetch()]);
    setPulling(false);
  };

  const openLibraryBook = (bookId: string) => {
    const book = books.find((b) => b.id === bookId);
    if (book?.status === 'ready') setSelectedBook(book);
  };

  return (
    <View className="flex-1 bg-black">
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: H_PADDING,
          paddingTop: 24,
          paddingBottom: bottomSpace,
          gap: 28,
        }}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={onRefresh}
            tintColor="#FFFFFF"
            colors={['#FFFFFF']}
            progressBackgroundColor="#1E1E1E"
          />
        }>
        <Text className="font-instrument text-3xl text-white">Shelves</Text>

        <TbrSection onOpenBook={openLibraryBook} />

        <View className="flex flex-col gap-3">
          <View className="flex flex-row items-center justify-between">
            <Text className="font-promptMedium text-base text-white">Your shelves</Text>
            <Pressable
              onPress={() => setCreating(true)}
              hitSlop={10}
              className="flex flex-row items-center gap-1">
              <PlusIcon size={14} color="#FFFFFF" weight="bold" />
              <Text className="font-promptRegular text-xs text-white">New shelf</Text>
            </Pressable>
          </View>

          {shelves.isPending ? (
            <ActivityIndicator color="#FFFFFF" className="py-6" />
          ) : shelves.isError ? (
            <View className="flex flex-col items-start gap-2">
              <Text className="font-promptLight text-sm text-red-400">
                {errorMessage(shelves.error)}
              </Text>
              <Pressable onPress={() => shelves.refetch()}>
                <Text className="font-promptLight text-sm text-white underline">Try again</Text>
              </Pressable>
            </View>
          ) : list.length === 0 ? (
            <Pressable
              onPress={() => setCreating(true)}
              className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/20 px-6 py-8">
              <Text className="text-3xl">📚</Text>
              <Text className="font-promptMedium text-sm text-white">Make your first shelf</Text>
              <Text className="text-center font-promptLight text-xs text-white/50">
                Group books by topic, like Tech, Music or History. A book can sit on as many shelves
                as you like.
              </Text>
            </Pressable>
          ) : (
            <View className="flex flex-row flex-wrap" style={{ gap: GAP }}>
              {list.map((shelf) => (
                <ShelfCard
                  key={shelf.id}
                  shelf={shelf}
                  width={cardWidth}
                  onPress={(s) => router.push({ pathname: '/shelf/[id]', params: { id: s.id } })}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {creating && (
        <ShelfEditor existingNames={list.map((s) => s.name)} onClose={() => setCreating(false)} />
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
