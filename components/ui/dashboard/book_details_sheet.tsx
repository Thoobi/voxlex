import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, ActivityIndicator, Pressable, TextInput } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BookOpenIcon,
  ScanIcon,
  BookmarkSimpleIcon,
  PencilSimpleIcon,
} from 'phosphor-react-native';
import { toast } from 'sonner-native';
import { useBooks } from '@/hooks/books/books';
import { useUpdateBook } from '@/hooks/books/update_book';
import { fontvariants } from '@/components/style/fonts';
import CustomButton from '@/components/ui/custom/button';
import { useChapters } from '@/hooks/books/chapters';
import { useChapter } from '@/hooks/books/chapter';
import {
  pickStartChapter,
  chapterSnippet,
  capitalizeFirst,
  SCANNED_NOTICE,
  bookNeedsDetails,
  titleMissing,
  displayAuthor,
} from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import type { Book } from '@/service/book/books';
import { useHardwareBack } from '@/hooks/ui/hardware_back';
import { useTbr, useAddToTbr, useRemoveFromTbr } from '@/hooks/profile/tbr';

interface BookDetailsSheetProps {
  /** Render this component only while a book is selected; it opens itself on mount. */
  book: Book;
  /** Called once the sheet has closed (swipe down / backdrop); unmount it then. */
  onClose: () => void;
  /** Called with the chapter index (starting at 1) to open the reader at. */
  onStartReading: (book: Book, chapterIndex: number) => void;
}

const COVER_WIDTH = 96;

export default function BookDetailsSheet({
  book: openedBook,
  onClose,
  onStartReading,
}: BookDetailsSheetProps) {
  // Follow the library's copy so an edited title/author shows here right away
  const { data: books } = useBooks();
  const book = books?.find((b) => b.id === openedBook.id) ?? openedBook;
  const updateBook = useUpdateBook();
  const needsDetails = bookNeedsDetails(book);
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [authorDraft, setAuthorDraft] = useState('');
  const [editError, setEditError] = useState<string>();

  const startEditing = () => {
    // Prefill only real values: not "Untitled", a UUID or "Unknown Author"
    const realTitle = titleMissing(book.title) ? '' : book.title;
    setTitleDraft(realTitle);
    setAuthorDraft(displayAuthor(book.author) ?? '');
    setEditError(undefined);
    setEditing(true);
  };

  const saveDetails = () => {
    const title = titleDraft.trim();
    const author = authorDraft.trim();
    if (!title) return setEditError('Add a title');
    const changes = {
      ...(title !== book.title && { title: title.slice(0, 255) }),
      ...(author && author !== book.author && { author: author.slice(0, 255) }),
    };
    if (Object.keys(changes).length === 0) return setEditing(false);
    updateBook.mutate(
      { bookId: book.id, ...changes },
      {
        onSuccess: () => {
          setEditing(false);
          toast.success('Details saved');
        },
        onError: (err) => setEditError(errorMessage(err)),
      }
    );
  };

  const sheetRef = useRef<BottomSheetModal>(null);
  // The sheet is drawn outside the app's SafeAreaView, so keep the CTA clear of the Android
  // navigation bar / iOS home indicator ourselves.
  const { bottom: bottomInset } = useSafeAreaInsets();
  const snapPoints = useMemo(() => ['85%'], []);

  // Mounted fresh for each book (see the home screen) and presented on mount. A new instance
  // every time means no stale modal state can carry over between opens.
  // Android back closes the sheet instead of leaving the screen
  useHardwareBack(() => {
    sheetRef.current?.dismiss();
    return true;
  });

  useEffect(() => {
    sheetRef.current?.present();
  }, []);

  // Find where reading starts (preface / chapter 1), then fetch that chapter for the snippet
  const chapters = useChapters(book.id);
  const startChapter = useMemo(() => pickStartChapter(chapters.data ?? []), [chapters.data]);
  const chapter = useChapter(book.id, startChapter?.chapter_index ?? null);
  const snippet = useMemo(() => (chapter.data ? chapterSnippet(chapter.data) : ''), [chapter.data]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.7}
        pressBehavior="close"
      />
    ),
    []
  );

  // "Want to read": is this library book on the TBR list?
  const tbr = useTbr();
  const addToTbr = useAddToTbr();
  const removeFromTbr = useRemoveFromTbr();
  const tbrItem = tbr.data?.find((item) => item.book_id === book.id);
  const toggleTbr = () => {
    if (tbrItem) removeFromTbr.mutate(tbrItem.id);
    // Title/author/cover default from the book
    else addToTbr.mutate({ book_id: book.id });
  };
  const tbrBusy = addToTbr.isPending || removeFromTbr.isPending;

  const isLoadingSnippet = chapters.isPending || (!!startChapter && chapter.isPending);
  const snippetError = chapters.error ?? chapter.error;

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      onDismiss={onClose}
      backdropComponent={renderBackdrop}
      backgroundStyle={{
        backgroundColor: '#121212',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
      }}
      handleIndicatorStyle={{ backgroundColor: '#4F4F4F', width: 40 }}>
      {
        <View className="flex-1">
          <BottomSheetScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 8,
              paddingBottom: 24,
              gap: 24,
            }}>
            {/* Cover + details */}
            <View className="flex flex-row gap-4">
              <View
                style={{ width: COVER_WIDTH, height: COVER_WIDTH * 1.4 }}
                className="overflow-hidden rounded-lg border border-base-border">
                {book.cover_url ? (
                  <Image
                    source={{ uri: book.cover_url }}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="flex h-full w-full items-center justify-center">
                    <LinearGradient
                      colors={['#424141', '#282727', '#0a0a0a']}
                      start={{ x: 0.2, y: 3 }}
                      end={{ x: 0.2, y: 0 }}
                      className="absolute left-0 right-0 top-0 h-full"
                    />
                    <BookOpenIcon size={28} color="#4F4F4F" />
                  </View>
                )}
              </View>

              <View className="flex flex-1 flex-col justify-center gap-1">
                <View className="flex flex-row items-start gap-2">
                  <Text className="flex-1 font-promptMedium text-lg text-white" numberOfLines={3}>
                    {capitalizeFirst(book.title)}
                  </Text>
                  {!editing && (
                    <Pressable
                      onPress={startEditing}
                      hitSlop={12}
                      accessibilityRole="button"
                      accessibilityLabel="Edit title and author">
                      <PencilSimpleIcon size={18} color="#FFFFFF99" />
                    </Pressable>
                  )}
                </View>
                {!!displayAuthor(book.author) && (
                  <Text className="font-promptLight text-sm text-white/60" numberOfLines={2}>
                    {displayAuthor(book.author)}
                  </Text>
                )}
                <Text className="font-promptLight text-xs text-white/40">
                  {book.total_chapters} {book.total_chapters === 1 ? 'chapter' : 'chapters'}
                </Text>
              </View>
            </View>

            {editing ? (
              <View className="flex flex-col gap-3 rounded-xl border border-base-border bg-white/[0.04] p-4">
                <Text className="font-promptMedium text-sm text-white">Edit details</Text>
                <DetailInput
                  label="Title"
                  value={titleDraft}
                  onChangeText={setTitleDraft}
                  autoFocus
                />
                <DetailInput label="Author" value={authorDraft} onChangeText={setAuthorDraft} />
                {!!editError && (
                  <Text className="font-promptLight text-xs text-red-400">{editError}</Text>
                )}
                <View className="flex flex-row justify-end gap-2">
                  <Pressable
                    onPress={() => setEditing(false)}
                    className="rounded-full bg-white/10 px-4 py-2">
                    <Text className="font-promptRegular text-xs text-white">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={saveDetails}
                    disabled={updateBook.isPending}
                    className="rounded-full bg-white px-4 py-2">
                    <Text className="font-promptMedium text-xs text-black">
                      {updateBook.isPending ? 'Saving…' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              needsDetails && (
                // The file had no usable title/author: ask the user to fill them in
                <Pressable
                  onPress={startEditing}
                  accessibilityRole="button"
                  className="flex flex-row items-center gap-3 rounded-lg border border-[#2D3FFF]/50 bg-[#2D3FFF]/15 px-3 py-3">
                  <PencilSimpleIcon size={18} color="#FFFFFF" />
                  <View className="flex-1">
                    <Text className="font-promptMedium text-sm text-white">
                      Add the book’s details
                    </Text>
                    <Text className="font-promptLight text-xs text-white/60">
                      We couldn’t find its {titleMissing(book.title) ? 'title' : 'author'} in the
                      file. Tap to add it.
                    </Text>
                  </View>
                </Pressable>
              )
            )}

            {book.is_scanned && (
              <View className="flex flex-row items-start gap-2 rounded-lg border border-[#FFCC00]/30 bg-[#FFCC00]/10 px-3 py-2.5">
                <ScanIcon size={16} color="#FFCC00" />
                <Text className="flex-1 font-promptLight text-xs leading-5 text-white/70">
                  {SCANNED_NOTICE} The preview below may show some of these mistakes.
                </Text>
              </View>
            )}

            {!!book.description && (
              <View className="flex flex-col gap-2">
                <Text className="font-promptMedium text-sm text-white">About this book</Text>
                <Text
                  className="font-promptLight text-sm leading-6 text-white/70"
                  numberOfLines={5}>
                  {book.description}
                </Text>
              </View>
            )}

            {/* Opening snippet */}
            <View className="flex flex-col gap-2">
              <Text className="font-promptMedium text-sm text-white">
                {startChapter ? `From ${capitalizeFirst(startChapter.title)}` : 'Preview'}
              </Text>
              {isLoadingSnippet ? (
                <ActivityIndicator color="#FFFFFF" className="py-6" />
              ) : snippetError ? (
                <Text className="font-promptLight text-sm text-red-400">
                  {errorMessage(snippetError)}
                </Text>
              ) : snippet ? (
                <Text className="font-promptLight text-sm leading-6 text-white/80">{snippet}</Text>
              ) : (
                <Text className="font-promptLight text-sm text-white/50">
                  No preview available.
                </Text>
              )}
            </View>
          </BottomSheetScrollView>

          <View
            className="border-t border-t-[#1E1E1E] px-5 pt-4"
            style={{ paddingBottom: bottomInset + 16 }}>
            <View className="flex flex-row items-center gap-3">
              <Pressable
                onPress={toggleTbr}
                disabled={tbrBusy || tbr.isPending}
                accessibilityRole="button"
                accessibilityState={{ selected: !!tbrItem }}
                accessibilityLabel={
                  tbrItem ? 'On your to-be-read list. Tap to remove' : 'Want to read'
                }
                className={`flex h-[52px] flex-row items-center gap-2 rounded-lg border px-4 ${
                  tbrItem ? 'border-[#FFCC00]/50 bg-[#FFCC00]/10' : 'border-base-border bg-white/5'
                }`}>
                <BookmarkSimpleIcon
                  size={18}
                  color={tbrItem ? '#FFCC00' : '#FFFFFF'}
                  weight={tbrItem ? 'fill' : 'regular'}
                />
                <Text
                  className={`font-promptRegular text-sm ${tbrItem ? 'text-[#FFCC00]' : 'text-white'}`}>
                  {tbrItem ? 'On TBR' : 'Want to read'}
                </Text>
              </Pressable>
              <View className="flex-1">
                <CustomButton
                  value="Start reading"
                  onPress={() => onStartReading(book, startChapter?.chapter_index ?? 1)}
                />
              </View>
            </View>
          </View>
        </View>
      }
    </BottomSheetModal>
  );
}

function DetailInput({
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
        className="border-b border-b-white/20 py-2 text-sm text-white"
      />
    </View>
  );
}
