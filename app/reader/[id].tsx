import { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
  type ScrollViewInstance,
  type TextStyle,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CaretLeftIcon, CaretRightIcon, ArrowLeftIcon, ScanIcon } from 'phosphor-react-native';
import { useBooks } from '@/hooks/books/books';
import { useChapters } from '@/hooks/books/chapters';
import { useChapter } from '@/hooks/books/chapter';
import { capitalizeFirst, SCANNED_NOTICE } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { chapterBlocks, splitByMarks, type DisplayBlock } from '@/lib/clean_blocks';
import type { TextMark } from '@/service/book/books';
import { usePlayerStore } from '@/store/player';
import { useSettingsStore, READER_TEXT_SIZES } from '@/store/settings';

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });
const ICON_SIZE = 28;

/** Paragraph text with its marks applied: citations ("[2]", "[Krakowiak, 2009]") small and dim. */
function MarkedText({
  text,
  marks,
  className,
  style,
}: {
  text: string;
  marks?: TextMark[];
  className: string;
  style?: TextStyle;
}) {
  return (
    <Text className={className} style={style}>
      {splitByMarks(text, marks).map((part, i) =>
        part.mark?.type === 'citation' ? (
          <Text key={i} className="font-promptLight text-xs text-white/40">
            {part.text}
          </Text>
        ) : (
          part.text
        )
      )}
    </Text>
  );
}

/** Heading size by level: 1 = chapter title … 4+ = minor section. Scales with the text size. */
function headingStyle(level: number | undefined, base: TextStyle): TextStyle {
  const factor = { 1: 1.6, 2: 1.35, 3: 1.2 }[level ?? 2] ?? 1.08;
  return {
    fontSize: (base.fontSize ?? 16) * factor,
    lineHeight: (base.lineHeight ?? 28) * Math.max(1.05, factor * 0.9),
  };
}

function ChapterBlock({ block, textStyle }: { block: DisplayBlock; textStyle: TextStyle }) {
  switch (block.type) {
    case 'heading':
      return (
        <Text
          style={headingStyle(block.level, textStyle)}
          className={`font-promptMedium text-white ${block.level === 1 ? 'mt-2' : 'mt-1'}`}>
          {block.text}
        </Text>
      );

    case 'text':
      return (
        <MarkedText
          text={block.text ?? ''}
          marks={block.marks}
          style={textStyle}
          className="font-promptLight text-white/85"
        />
      );

    case 'list':
      return (
        <View className="flex flex-col gap-2.5 pl-1">
          {block.items.map((item, i) => (
            <View key={i} className="flex flex-row gap-3">
              <Text
                style={textStyle}
                className={`font-promptRegular text-white/60 ${
                  block.ordered ? 'min-w-[22px] text-right' : ''
                }`}>
                {block.ordered ? `${(block.start ?? 1) + i}.` : '•'}
              </Text>
              <MarkedText
                text={item.text}
                marks={item.marks}
                style={textStyle}
                className="flex-1 font-promptLight text-white/85"
              />
            </View>
          ))}
        </View>
      );

    case 'code':
      // Monospace, no wrapping: long lines scroll sideways so indentation stays intact
      return (
        <View className="overflow-hidden rounded-lg border border-base-border bg-white/[0.04]">
          {!!block.language && (
            <Text className="border-b border-b-base-border px-3 py-1.5 font-promptLight text-[10px] uppercase tracking-wider text-white/40">
              {block.language}
            </Text>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text
              style={{
                fontFamily: MONO,
                fontSize: Math.max(12, (textStyle.fontSize ?? 16) - 3),
                lineHeight: Math.max(18, (textStyle.lineHeight ?? 28) - 8),
              }}
              className="p-3 text-white/85">
              {block.text}
            </Text>
          </ScrollView>
        </View>
      );

    case 'footnote':
      return (
        <View className="flex flex-row gap-2 border-l-2 border-l-white/15 pl-3">
          {!!block.marker && (
            <Text className="font-promptRegular text-xs leading-5 text-white/50">
              {block.marker}
            </Text>
          )}
          <Text className="flex-1 font-promptLight text-xs leading-5 text-white/55">
            {block.text}
          </Text>
        </View>
      );

    case 'image': {
      if (!block.image_url) return null;
      // Icons (tip/note markers) stay small, never full-width figures
      if (block.role === 'icon') {
        return (
          <Image
            source={{ uri: block.image_url }}
            style={{
              width: ICON_SIZE,
              height:
                block.width && block.height ? (ICON_SIZE * block.height) / block.width : ICON_SIZE,
            }}
            resizeMode="contain"
          />
        );
      }
      return (
        <Figure
          url={block.image_url}
          width={block.width}
          height={block.height}
          caption={block.caption}
        />
      );
    }

    case 'math':
      // EPUB equations usually have no image; read the spoken stand-in instead
      if (!block.image_url) {
        return block.spoken ? (
          <Text style={textStyle} className="text-center font-prompt-light-italic text-white/70">
            {block.spoken}
          </Text>
        ) : null;
      }
      return <Figure url={block.image_url} width={block.width} height={block.height} />;

    default: {
      // A block type newer than this app: show its text if it has any
      const text = (block as { text?: unknown }).text;
      return typeof text === 'string' && text ? (
        <Text style={textStyle} className="font-promptLight text-white/85">
          {text}
        </Text>
      ) : null;
    }
  }
}

function Figure({
  url,
  width,
  height,
  caption,
}: {
  url: string;
  width?: number;
  height?: number;
  caption?: string;
}) {
  const aspectRatio = width && height ? width / height : 16 / 9;
  return (
    <View className="flex flex-col gap-2">
      <Image
        source={{ uri: url }}
        style={{ width: '100%', aspectRatio, backgroundColor: '#FFFFFF0D' }}
        resizeMode="contain"
        className="rounded-md"
      />
      {!!caption && (
        <Text className="text-center font-promptLight text-xs text-white/50">{caption}</Text>
      )}
    </View>
  );
}

export default function Reader() {
  const router = useRouter();
  const { id, chapter: chapterParam } = useLocalSearchParams<{ id: string; chapter?: string }>();
  const [chapterIndex, setChapterIndex] = useState(() => Math.max(1, Number(chapterParam) || 1));
  const scrollRef = useRef<ScrollViewInstance>(null);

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
          {/* Book title + author (the chapter's own heading opens the page below) */}
          {!!book?.author && (
            <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
              {book.author}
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
          blocks.map((block, i) => <ChapterBlock key={i} block={block} textStyle={textStyle} />)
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
          onPress={() => setChapterIndex((i) => i - 1)}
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
          onPress={() => setChapterIndex((i) => i + 1)}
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
