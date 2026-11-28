import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, FlatList } from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookmarkSimpleIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ScanIcon,
  XIcon,
} from 'phosphor-react-native';
import { useBooks } from '@/hooks/books/books';
import { useChapters } from '@/hooks/books/chapters';
import { useChapter } from '@/hooks/books/chapter';
import { useHighlights, useReadingPosition, useSaveReadingPosition } from '@/hooks/reading/reading';
import { capitalizeFirst, SCANNED_NOTICE } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { chapterBlocks, type DisplayBlock } from '@/lib/clean_blocks';
import { blockText } from '@/lib/read_along';
import { ChapterBlock } from '@/components/ui/reader/chapter_block';
import SelectionSheet from '@/components/ui/reader/selection_sheet';
import { useSheetItem } from '@/hooks/ui/sheet_item';
import { usePlayerStore } from '@/store/player';
import { useSettingsStore, READER_TEXT_SIZES } from '@/store/settings';
import type { Highlight } from '@/service/reading';

const ACCENT = '#FFCC00';
/** Room above a paragraph scrolled to, so it isn't flush with the top bar */
const SCROLL_MARGIN = 16;
const PARAGRAPH_GAP = 22;
const EMPTY_BLOCKS: DisplayBlock[] = [];
/** A paragraph counts as on screen once this much of it shows */
const VIEWABILITY = { itemVisiblePercentThreshold: 10 };

export default function Reader() {
  const router = useRouter();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const {
    id,
    chapter: chapterParam,
    block: blockParam,
  } = useLocalSearchParams<{ id: string; chapter?: string; block?: string }>();
  // Where this reader opened; fixed for its lifetime
  const [openedAt] = useState(() => ({
    chapter: Math.max(1, Number(chapterParam) || 1),
    block: Math.max(0, Number(blockParam) || 0),
  }));
  const [chapterIndex, setChapterIndex] = useState(openedAt.chapter);
  const listRef = useRef<FlatList<DisplayBlock>>(null);

  // Draw the paragraphs once the slide-in has finished: drawing them first held the animation
  // back, so the screen took a moment to appear. The top bar shows straight away.
  const navigation = useNavigation();
  const [transitionDone, setTransitionDone] = useState(false);
  useEffect(() => {
    const done = () => setTransitionDone(true);
    const unsubscribe = navigation.addListener('transitionEnd' as never, done);
    // In case no transition runs (opened without an animation)
    const fallback = setTimeout(done, 450);
    return () => {
      unsubscribe();
      clearTimeout(fallback);
    };
  }, [navigation]);
  // Paragraph to scroll to once the chapter's paragraphs arrive (opened at a paragraph, or
  // jumped to one in another chapter). 0 = the top.
  const pendingBlock = useRef(openedAt.block);

  const book = useBooks().data?.find((b) => b.id === id);
  const bookId = id ?? null;
  const chapters = useChapters(bookId);
  const chapter = useChapter(bookId, chapterIndex);
  const highlights = useHighlights(bookId, chapterIndex);
  const position = useReadingPosition(bookId);
  const savePosition = useSaveReadingPosition();
  const textStyle = READER_TEXT_SIZES[useSettingsStore((s) => s.readerTextSize)];
  // blocks_version 2: as sent; older books: client-side cleanup of per-page PDF text
  const chapterData = chapter.data;
  const blocks = useMemo(() => (chapterData ? chapterBlocks(chapterData) : []), [chapterData]);

  const highlightsByBlock = useMemo(() => {
    const map = new Map<number, Highlight[]>();
    for (const h of highlights.data ?? []) {
      map.set(h.block_index, [...(map.get(h.block_index) ?? []), h]);
    }
    return map;
  }, [highlights.data]);

  const total = chapters.data?.length ?? book?.total_chapters ?? 0;
  const hasPrev = chapterIndex > 1;
  const hasNext = total > 0 && chapterIndex < total;
  const nextTitle = chapters.data?.find((c) => c.chapter_index === chapterIndex + 1)?.title;

  // This is the book being read now: show it in the mini/full player
  const setReading = usePlayerStore((s) => s.setReading);
  const chapterTitle = chapter.data?.title;
  useEffect(() => {
    if (book && chapterTitle !== undefined) setReading(book, chapterIndex, chapterTitle);
  }, [book, chapterIndex, chapterTitle, setReading]);

  // --- Scrolling to paragraphs -----------------------------------------------------------------
  const scrollToBlock = useCallback((index: number, animated: boolean) => {
    listRef.current?.scrollToIndex({ index, animated, viewOffset: SCROLL_MARGIN });
  }, []);

  // Each chapter starts at the top…
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [chapterIndex]);

  // …unless it was opened at (or jumped to) a paragraph
  useEffect(() => {
    const target = pendingBlock.current;
    // Paragraphs are only in the list once the slide-in has finished
    if (!transitionDone || target <= 0 || target >= blocks.length) return;
    pendingBlock.current = 0;
    requestAnimationFrame(() => scrollToBlock(target, false));
  }, [blocks, transitionDone, scrollToBlock]);

  // Paragraphs far down haven't been measured yet: scroll near them by the average height, then
  // try again once they're drawn
  const handleScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
      setTimeout(() => scrollToBlock(index, false), 120);
    },
    [scrollToBlock]
  );

  /** The first paragraph on screen: where the reader is now */
  const firstVisible = useRef(0);
  // Stable (FlatList doesn't allow this callback to change)
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const indexes = viewableItems
        .map((v) => v.index)
        .filter((i): i is number => typeof i === 'number');
      if (indexes.length) firstVisible.current = Math.min(...indexes);
    },
    []
  );

  const goToChapter = (index: number) => {
    pendingBlock.current = 0;
    setChapterIndex(index);
  };

  /** Jump to a paragraph, in this chapter or another one */
  const jumpTo = (toChapter: number, toBlock: number) => {
    if (toChapter !== chapterIndex) {
      pendingBlock.current = toBlock;
      setChapterIndex(toChapter);
    } else if (!transitionDone) {
      // Paragraphs aren't drawn yet: scroll there once they are
      pendingBlock.current = toBlock;
    } else if (toBlock < blocks.length) {
      scrollToBlock(toBlock, true);
    }
  };

  // --- Where I stopped / where to pick up -----------------------------------------------------
  const saved = position.data;
  const stoppedHere = saved && saved.chapter_index === chapterIndex ? saved.block_index : null;
  const [continueDismissed, setContinueDismissed] = useState(false);
  // Offer to continue only when the saved place isn't where this reader opened
  const offerContinue =
    !!saved &&
    !continueDismissed &&
    (saved.chapter_index !== openedAt.chapter || saved.block_index !== openedAt.block);

  const markStopped = useCallback(
    (blockIndex: number) => {
      if (!bookId) return;
      setContinueDismissed(true);
      savePosition.mutate(
        { bookId, chapter_index: chapterIndex, block_index: blockIndex },
        {
          onSuccess: () => toast.success(`Place saved · Chapter ${chapterIndex}`),
          onError: (err) =>
            toast.error('Couldn’t save your place', { description: errorMessage(err) }),
        }
      );
    },
    [bookId, chapterIndex, savePosition]
  );

  // --- Selection (highlight / define / word bank) ---------------------------------------------
  // Long-pressed paragraph (kept while the sheet slides closed) and whether the sheet is open
  const [selectedBlock, selectionOpen, setSelectedBlock] = useSheetItem<number>();
  const selected = selectedBlock !== null ? blocks[selectedBlock] : undefined;

  const renderBlock = useCallback(
    ({ item, index }: { item: DisplayBlock; index: number }) => (
      <Pressable
        onLongPress={() => setSelectedBlock(index)}
        delayLongPress={350}
        accessibilityHint="Long press to highlight, look up or save a word">
        {stoppedHere === index && (
          <View className="mb-2 flex flex-row items-center gap-1.5">
            <BookmarkSimpleIcon color={ACCENT} size={12} weight="fill" />
            <Text className="font-promptRegular text-[11px] uppercase tracking-[2px] text-[#FFCC00]/80">
              You stopped here
            </Text>
          </View>
        )}
        <ChapterBlock
          block={item}
          textStyle={textStyle}
          highlights={highlightsByBlock.get(index)}
        />
      </Pressable>
    ),
    [stoppedHere, textStyle, highlightsByBlock, setSelectedBlock]
  );

  const header = (
    <View className="flex flex-col gap-[22px] pb-[22px]">
      {offerContinue && saved && (
        <View className="flex flex-row items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] py-3 pl-4 pr-3">
          <BookmarkSimpleIcon color={ACCENT} size={18} weight="fill" />
          <View className="flex-1">
            <Text className="font-promptRegular text-sm text-white">Pick up where you stopped</Text>
            <Text className="font-promptLight text-xs text-white/50">
              Chapter {saved.chapter_index}
              {saved.chapter_index === chapterIndex ? ' · further down this page' : ''}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setContinueDismissed(true);
              jumpTo(saved.chapter_index, saved.block_index);
            }}
            className="rounded-full px-3.5 py-2"
            style={{ backgroundColor: ACCENT }}>
            <Text className="font-promptMedium text-xs text-[#0a0a0a]">Continue</Text>
          </Pressable>
          <Pressable
            onPress={() => setContinueDismissed(true)}
            hitSlop={10}
            accessibilityLabel="Dismiss">
            <XIcon color="rgba(255,255,255,0.5)" size={16} />
          </Pressable>
        </View>
      )}

      {book?.is_scanned && (
        <View className="flex flex-row items-start gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5">
          <ScanIcon size={14} color={ACCENT} />
          <Text className="flex-1 font-promptLight text-xs leading-5 text-white/60">
            {SCANNED_NOTICE}
          </Text>
        </View>
      )}

      <Text className="font-promptRegular text-[11px] uppercase tracking-[3px] text-white/40">
        Chapter {chapterIndex}
      </Text>

      {chapter.isPending || (!transitionDone && blocks.length > 0) ? (
        <ActivityIndicator color="#FFFFFF" className="py-20" />
      ) : chapter.isError ? (
        <View className="flex flex-col items-start gap-2 py-10">
          <Text className="font-promptLight text-sm text-red-400">
            {errorMessage(chapter.error, { 404: "This chapter couldn't be found." })}
          </Text>
          <Pressable onPress={() => chapter.refetch()} hitSlop={12}>
            <Text className="font-promptLight text-sm text-white underline">Try again</Text>
          </Pressable>
        </View>
      ) : (
        !blocks.length && (
          // Fallback when a chapter has no blocks
          <Text style={textStyle} className="font-promptLight text-white/85">
            {chapter.data.content_text}
          </Text>
        )
      )}
    </View>
  );

  // End of chapter: carry on, or step back
  const footer =
    chapter.isSuccess && (hasNext || hasPrev) ? (
      <View className="mt-14 flex flex-col gap-4">
        {hasNext && (
          <Pressable
            onPress={() => goToChapter(chapterIndex + 1)}
            accessibilityRole="button"
            accessibilityLabel={`Next chapter${nextTitle ? `: ${nextTitle}` : ''}`}
            className="flex flex-row items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4">
            <View className="flex-1 gap-1">
              <Text className="font-promptRegular text-[11px] uppercase tracking-[2px] text-white/40">
                Next chapter
              </Text>
              <Text className="font-promptMedium text-base text-white" numberOfLines={2}>
                {nextTitle ? capitalizeFirst(nextTitle) : `Chapter ${chapterIndex + 1}`}
              </Text>
            </View>
            <View className="rounded-full p-2.5" style={{ backgroundColor: ACCENT }}>
              <ArrowRightIcon color="#0a0a0a" size={18} weight="bold" />
            </View>
          </Pressable>
        )}
        {hasPrev && (
          <Pressable
            onPress={() => goToChapter(chapterIndex - 1)}
            hitSlop={12}
            accessibilityRole="button"
            className="flex flex-row items-center gap-1 self-center">
            <CaretLeftIcon color="rgba(255,255,255,0.5)" size={14} />
            <Text className="font-promptLight text-xs text-white/50">Previous chapter</Text>
          </Pressable>
        )}
      </View>
    ) : undefined;

  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />

      {/* Top bar: back, book title, mark my place, chapter switcher */}
      <View className="flex flex-row items-center gap-3 px-4 py-3">
        <Pressable
          onPress={() => router.back()}
          hitSlop={16}
          accessibilityRole="button"
          accessibilityLabel="Back"
          android_ripple={{ color: 'rgba(255,255,255,0.2)', borderless: true, radius: 22 }}>
          <ArrowLeftIcon color="#FFFFFF" size={22} />
        </Pressable>
        <Text className="flex-1 font-promptLight text-xs text-white/60" numberOfLines={1}>
          {book ? capitalizeFirst(book.title) : ''}
        </Text>
        <Pressable
          onPress={() => markStopped(firstVisible.current)}
          disabled={!chapter.isSuccess || savePosition.isPending}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Mark where I stopped">
          <BookmarkSimpleIcon
            color={stoppedHere !== null ? ACCENT : 'rgba(255,255,255,0.7)'}
            size={20}
            weight={stoppedHere !== null ? 'fill' : 'regular'}
          />
        </Pressable>
        <View className="flex flex-row items-center gap-1">
          <Pressable
            onPress={() => goToChapter(chapterIndex - 1)}
            disabled={!hasPrev}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Previous chapter"
            className={hasPrev ? '' : 'opacity-25'}>
            <CaretLeftIcon color="#FFFFFF" size={16} />
          </Pressable>
          <Text className="min-w-[36px] text-center font-promptLight text-xs text-white/50">
            {total ? `${chapterIndex} / ${total}` : ''}
          </Text>
          <Pressable
            onPress={() => goToChapter(chapterIndex + 1)}
            disabled={!hasNext}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Next chapter"
            className={hasNext ? '' : 'opacity-25'}>
            <CaretRightIcon color="#FFFFFF" size={16} />
          </Pressable>
        </View>
      </View>

      {/* Only paragraphs on or near the screen are drawn, so long chapters open and scroll fast */}
      <FlatList
        ref={listRef}
        data={transitionDone ? blocks : EMPTY_BLOCKS}
        keyExtractor={(_block, i) => `${chapterIndex}-${i}`}
        renderItem={renderBlock}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ItemSeparatorComponent={ParagraphGap}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={VIEWABILITY}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={9}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 40 + bottomInset,
        }}
      />

      {selected && selectedBlock !== null && bookId && (
        <SelectionSheet
          open={selectionOpen}
          bookId={bookId}
          chapterIndex={chapterIndex}
          blockIndex={selectedBlock}
          text={blockText(selected)}
          canHighlight={selected.type === 'text'}
          highlights={highlightsByBlock.get(selectedBlock) ?? []}
          onStopHere={() => markStopped(selectedBlock)}
          onClose={() => setSelectedBlock(null)}
        />
      )}
    </View>
  );
}

function ParagraphGap() {
  return <View style={{ height: PARAGRAPH_GAP }} />;
}
