import { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  type ScrollViewInstance,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CaretLeftIcon, CaretRightIcon, ArrowLeftIcon, ScanIcon } from 'phosphor-react-native';
import { useBooks } from '@/hooks/books/books';
import { useChapters } from '@/hooks/books/chapters';
import { useChapter } from '@/hooks/books/chapter';
import { capitalizeFirst, SCANNED_NOTICE } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { chapterBlocks } from '@/lib/clean_blocks';
import { ChapterBlock } from '@/components/ui/reader/chapter_block';
import { usePlayerStore } from '@/store/player';
import { useSettingsStore, READER_TEXT_SIZES } from '@/store/settings';

export default function Reader() {
  const router = useRouter();
  const {
    id,
    chapter: chapterParam,
    block: blockParam,
  } = useLocalSearchParams<{ id: string; chapter?: string; block?: string }>();
  const [chapterIndex, setChapterIndex] = useState(() => Math.max(1, Number(chapterParam) || 1));
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Paragraph to open at (from Read Along), in the chapter the reader opened with. 0 = the top.
  const [pendingBlock, setPendingBlock] = useState(() => Math.max(0, Number(blockParam) || 0));

  const book = useBooks().data?.find((b) => b.id === id);
  const chapters = useChapters(id ?? null);
  const chapter = useChapter(id ?? null, chapterIndex);
  // PDF text: strip page headers/footers, rejoin page breaks, rebuild inline lists
  const textStyle = READER_TEXT_SIZES[useSettingsStore((s) => s.readerTextSize)];
  // blocks_version 2: as sent; older books: client-side cleanup of per-page PDF text
  const chapterData = chapter.data;
  const blocks = useMemo(() => (chapterData ? chapterBlocks(chapterData) : []), [chapterData]);

  const total = chapters.data?.length ?? book?.total_chapters ?? 0;
  const hasPrev = chapterIndex > 1;
  const hasNext = total > 0 && chapterIndex < total;

  // This is the book being read now: show it in the mini/full player
  const setReading = usePlayerStore((s) => s.setReading);
  const chapterTitle = chapter.data?.title;
  useEffect(() => {
    if (book && chapterTitle !== undefined) setReading(book, chapterIndex, chapterTitle);
  }, [book, chapterIndex, chapterTitle, setReading]);

  // Start each chapter at the top
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [chapterIndex]);

  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />

      {/* Top bar */}
      <View className="flex flex-row items-center gap-3 border-b border-b-[#E6E0E91F] px-4 py-3">
        <Pressable
          onPress={() => router.back()}
          hitSlop={16}
          android_ripple={{ color: 'rgba(255,255,255,0.2)', borderless: true, radius: 22 }}>
          <ArrowLeftIcon color="#FFFFFF" size={24} />
        </Pressable>
        <View className="flex-1">
          <Text className="font-promptRegular text-sm text-white" numberOfLines={1}>
            {book ? capitalizeFirst(book.title) : ''}
          </Text>
          {!!chapter.data?.title && (
            <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
              {capitalizeFirst(chapter.data.title)}
            </Text>
          )}
        </View>
      </View>

      {book?.is_scanned && (
        <View className="flex flex-row items-start gap-2 bg-[#FFCC00]/10 px-4 py-2">
          <ScanIcon size={14} color="#FFCC00" />
          <Text className="flex-1 font-promptLight text-xs text-white/70">{SCANNED_NOTICE}</Text>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingVertical: 24,
          gap: 18,
          flexGrow: 1,
        }}>
        {chapter.isPending ? (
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
        ) : blocks.length ? (
          blocks.map((block, i) => (
            <View
              key={i}
              onLayout={
                pendingBlock > 0 && i === pendingBlock
                  ? (e) => {
                      scrollRef.current?.scrollTo({
                        y: Math.max(0, e.nativeEvent.layout.y - 16),
                        animated: false,
                      });
                      setPendingBlock(0);
                    }
                  : undefined
              }>
              <ChapterBlock block={block} textStyle={textStyle} />
            </View>
          ))
        ) : (
          // Fallback when a chapter has no blocks
          <Text style={textStyle} className="font-promptLight text-white/85">
            {chapter.data.content_text}
          </Text>
        )}
      </ScrollView>

      {/* Chapter navigation */}
      <View className="flex flex-row items-center justify-between border-t border-t-[#E6E0E91F] px-4 py-3">
        <Pressable
          onPress={() => {
            setPendingBlock(0);
            setChapterIndex((i) => i - 1);
          }}
          disabled={!hasPrev}
          hitSlop={12}
          className={`flex flex-row items-center gap-1 ${hasPrev ? '' : 'opacity-30'}`}>
          <CaretLeftIcon color="#FFFFFF" size={18} />
          <Text className="font-promptRegular text-sm text-white">Previous</Text>
        </Pressable>
        <Text className="font-promptLight text-xs text-white/50">
          {total ? `${chapterIndex} of ${total}` : ''}
        </Text>
        <Pressable
          onPress={() => {
            setPendingBlock(0);
            setChapterIndex((i) => i + 1);
          }}
          disabled={!hasNext}
          hitSlop={12}
          className={`flex flex-row items-center gap-1 ${hasNext ? '' : 'opacity-30'}`}>
          <Text className="font-promptRegular text-sm text-white">Next</Text>
          <CaretRightIcon color="#FFFFFF" size={18} />
        </Pressable>
      </View>
    </View>
  );
}
