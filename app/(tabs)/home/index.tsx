import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { useSheetItem } from '@/hooks/ui/sheet_item';
import { BlurTargetView } from 'expo-blur';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import BookCard, { type CardRect } from '@/components/ui/dashboard/book_card';
import BookActionsOverlay from '@/components/ui/dashboard/book_actions_overlay';
import ShelfPicker from '@/components/ui/shelves/shelf_picker';
import Animated, { LinearTransition, ZoomOut } from 'react-native-reanimated';
import BookDetailsSheet from '@/components/ui/dashboard/book_details_sheet';
import ScannedNotice from '@/components/ui/dashboard/scanned_notice';
import AddActionsSheet, { type AddAction } from '@/components/ui/dashboard/add_actions_sheet';
import { usePickAndUploadBook } from '@/hooks/extract/pick_and_upload';
import { useBookPress } from '@/hooks/books/book_press';
import { PlusIcon } from 'phosphor-react-native';
import { usePlayerStore } from '@/store/player';
import { TAB_BAR_HEIGHT } from '@/components/ui/custom/tab_bar';
import { PLAYER_COLLAPSED_HEIGHT } from '@/constant';
import { FAB_STYLE, FabBackground } from '@/components/ui/custom/fab_style';
import { useRouter } from 'expo-router';
import type { Book } from '@/service/book/books';
import { useBooks } from '@/hooks/books/books';
import { errorMessage } from '@/lib/errors';

// Room for the mini player + tab bar (and the floating + button) over the bottom of the screen
const BOTTOM_OVERLAY_SPACE = 220;
const FAB_GAP = 16;
const H_PADDING = 16;
const COLUMNS = 3;
const GAP = 12;

export default function Home() {
  const { data: books, isPending, isError, error, refetch } = useBooks();
  const { width: screenWidth } = useWindowDimensions();
  const router = useRouter();
  // The book in the details sheet (kept while it slides closed) and whether it's open
  const [selectedBook, detailsOpen, setSelectedBook] = useSheetItem<Book>();
  // Ready → details sheet; processing/failed → say so (every tap gets a response)
  const handleBookPress = useBookPress(setSelectedBook);
  // Long-pressed book + where its card sits, for the lift-out Edit / Delete menu
  const [actionsFor, setActionsFor] = useState<{ book: Book; rect: CardRect } | null>(null);
  const [shelvesFor, setShelvesFor] = useState<Book | null>(null);
  // Stable, so memoized book cards don't re-render when something else on this screen changes
  const handleBookLongPress = useCallback(
    (book: Book, rect: CardRect) => {
      // Only one overlay at a time (and no lingering details sheet)
      setSelectedBook(null);
      setActionsFor({ book, rect });
    },
    [setSelectedBook]
  );
  const [showAddActions, setShowAddActions] = useState(false);
  // Same file already uploaded (409): offer to open that book's details instead
  const { pickAndUpload, isUploading } = usePickAndUploadBook({
    onAlreadyInLibrary: setSelectedBook,
  });
  // The + floats just above whatever sits at the bottom: the mini player when a book is open,
  // otherwise the tab bar.
  const hasBook = usePlayerStore((s) => s.currentlyPlaying !== null);
  const libraryRef = useRef<ComponentRef<typeof View>>(null);
  const fabBottom = (hasBook ? PLAYER_COLLAPSED_HEIGHT : TAB_BAR_HEIGHT) + FAB_GAP;

  const handleAddAction = (action: AddAction) => {
    setShowAddActions(false);
    if (action === 'upload') void pickAndUpload();
  };

  const startReading = (book: Book, chapterIndex: number) => {
    setSelectedBook(null);
    router.push({ pathname: '/reader/[id]', params: { id: book.id, chapter: chapterIndex } });
  };
  // Exactly 3 per row on any screen: (available width − gaps between columns) / columns
  const cardWidth = Math.floor((screenWidth - H_PADDING * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  // Track pull-to-refresh separately: `isRefetching` is also true during background polling
  const [pulling, setPulling] = useState(false);
  const onPullRefresh = async () => {
    setPulling(true);
    await refetch();
    setPulling(false);
  };

  return (
    <View className="flex-1 bg-black">
      {/* What the Add to library menu blurs behind it (Android needs an explicit target) */}
      <BlurTargetView ref={libraryRef} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: H_PADDING,
            paddingTop: 16,
            paddingBottom: BOTTOM_OVERLAY_SPACE,
            backgroundColor: '#000000',
          }}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={onPullRefresh}
              tintColor="#FFFFFF"
              colors={['#FFFFFF']}
              progressBackgroundColor="#1E1E1E"
            />
          }>
          <View className="flex flex-col gap-4">
            <Text className="font-instrument text-xl text-white/80">Your Library</Text>
            {!!books && <ScannedNotice books={books} />}

            {isPending ? (
              <ActivityIndicator color="#FFFFFF" className="py-10" />
            ) : isError ? (
              <View className="flex flex-col items-start gap-2 py-6">
                <Text className="font-promptLight text-sm text-red-400">
                  {errorMessage(error, { 401: 'Your session expired. Please log in again.' })}
                </Text>
                <Pressable onPress={() => refetch()} hitSlop={12}>
                  <Text className="font-promptLight text-sm text-white underline">Try again</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View className="flex flex-row flex-wrap" style={{ columnGap: GAP, rowGap: 20 }}>
                  {books.map((book) => (
                    // Deleted cards shrink away; the rest slide into the gap
                    <Animated.View
                      key={book.id}
                      exiting={ZoomOut.duration(220)}
                      layout={LinearTransition.duration(240)}
                      // Hidden while its lifted copy is shown in the actions overlay
                      style={{ opacity: actionsFor?.book.id === book.id ? 0 : 1 }}>
                      <BookCard
                        book={book}
                        width={cardWidth}
                        onPress={handleBookPress}
                        onLongPress={handleBookLongPress}
                      />
                    </Animated.View>
                  ))}
                </View>
                {books.length === 0 && (
                  <Text className="font-promptLight text-sm text-white/50">
                    No books yet. Tap + to add an EPUB or PDF.
                  </Text>
                )}
              </>
            )}
          </View>
        </ScrollView>
      </BlurTargetView>

      <Pressable
        onPress={() => setShowAddActions(true)}
        disabled={isUploading}
        accessibilityRole="button"
        accessibilityLabel="Add to library"
        android_ripple={{ color: 'rgba(255, 255, 255, 0.25)', borderless: true, radius: 24 }}
        style={[
          FAB_STYLE,
          { position: 'absolute', right: 20, bottom: fabBottom },
          isUploading && { opacity: 0.5 },
          // The menu's × replaces it while open (and dips down), so don't let this one peek out
          showAddActions && { opacity: 0 },
        ]}>
        <FabBackground />
        {isUploading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <PlusIcon size={22} color="#FFFFFF" weight="bold" />
        )}
      </Pressable>

      {showAddActions && (
        <AddActionsSheet
          fabBottom={fabBottom}
          blurTarget={libraryRef}
          onClose={() => setShowAddActions(false)}
          onSelect={handleAddAction}
        />
      )}
      {actionsFor && (
        <BookActionsOverlay
          key={`actions-${actionsFor.book.id}`}
          book={actionsFor.book}
          rect={actionsFor.rect}
          onClose={() => setActionsFor(null)}
          onAddToShelf={setShelvesFor}
        />
      )}
      {shelvesFor && (
        <ShelfPicker
          key={`shelves-${shelvesFor.id}`}
          book={shelvesFor}
          onClose={() => setShelvesFor(null)}
        />
      )}
      {selectedBook && (
        <BookDetailsSheet
          book={selectedBook}
          open={detailsOpen}
          onClose={() => setSelectedBook(null)}
          onStartReading={startReading}
        />
      )}
    </View>
  );
}
