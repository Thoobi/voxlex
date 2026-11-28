import {
  View,
  Text,
  Image,
  Pressable,
  ActivityIndicator,
  Share,
  StyleSheet,
  type TextStyle,
} from 'react-native';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { useRouter } from 'expo-router';
import {
  BottomSheetFlatList,
  useBottomSheet,
  type BottomSheetBackgroundProps,
  type BottomSheetFlatListMethods,
} from '@gorhom/bottom-sheet';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurTargetView, BlurView } from 'expo-blur';
import { BLUR_METHOD, CAN_BLUR } from '@/lib/blur';
import { toast } from 'sonner-native';
import { ArrowDownIcon, QuotesIcon, ShareNetworkIcon, XIcon } from 'phosphor-react-native';
import { usePlayerStore } from '@/store/player';
import { useSettingsStore, READER_TEXT_SIZES } from '@/store/settings';
import { usePlayerChapter } from '@/hooks/player/chapter_nav';
import { useCreateNote } from '@/hooks/notes/notes';
import { NOTE_MAX } from '@/service/notes';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { blockText } from '@/lib/read_along';
import type { DisplayBlock } from '@/lib/clean_blocks';
import { ChapterBlock } from '@/components/ui/reader/chapter_block';
import { PanelSheet } from './panel_sheet';
import type { SharedValue } from 'react-native-reanimated';

/** Read Along text is this much larger than the reader's. */
const READ_ALONG_SCALE = 1.25;
/** Where the current paragraph sits, as a fraction of the visible height from the top */
const FOCUS_LINE = 0.28;
/** After the user scrolls by hand, follow the narration again after this long */
const RESUME_FOLLOW_MS = 5000;
const DIMMED_OPACITY = 0.3;
const PARAGRAPH_GAP = 22;
const BG = '#0a0a0a';

/** Blurred, darkened book cover behind the text. */
function CoverBackground({ style }: BottomSheetBackgroundProps) {
  const coverUrl = usePlayerStore((s) => s.currentlyPlaying?.coverUrl);
  // On Android, BlurView blurs what's inside this target (on iOS it blurs whatever is behind it)
  const coverRef = useRef<ComponentRef<typeof View>>(null);
  return (
    <View pointerEvents="none" style={[style, styles.background]}>
      {!!coverUrl &&
        (CAN_BLUR ? (
          <>
            <BlurTargetView ref={coverRef} style={StyleSheet.absoluteFill}>
              <Image
                source={{ uri: coverUrl }}
                resizeMode="cover"
                style={StyleSheet.absoluteFill}
              />
            </BlurTargetView>
            <BlurView
              blurTarget={coverRef}
              blurMethod={BLUR_METHOD}
              intensity={100}
              blurReductionFactor={2}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          </>
        ) : (
          // Older Android: the image's own blur
          <Image
            source={{ uri: coverUrl }}
            blurRadius={40}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
        ))}
      <LinearGradient
        colors={['rgba(10,10,10,0.55)', 'rgba(10,10,10,0.8)', BG]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const ReadAlongBlock = memo(function ReadAlongBlock({
  block,
  index,
  active,
  selected,
  textStyle,
  onPress,
  onLongPress,
}: {
  block: DisplayBlock;
  index: number;
  active: boolean;
  selected: boolean;
  textStyle: TextStyle;
  onPress: (index: number) => void;
  onLongPress: (index: number) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(index)}
      onLongPress={() => onLongPress(index)}
      delayLongPress={350}
      accessibilityHint="Tap to read from here, long press to save or share">
      <Animated.View
        className={`-mx-3 rounded-xl px-3 py-1 ${selected ? 'bg-white/10' : ''}`}
        style={{
          opacity: active || selected ? 1 : DIMMED_OPACITY,
          transitionProperty: 'opacity',
          transitionDuration: 400,
        }}>
        <ChapterBlock block={block} textStyle={textStyle} />
      </Animated.View>
    </Pressable>
  );
});

/**
 * The current chapter, lyrics style: the paragraph being narrated is lit and kept near the top,
 * the rest dimmed. Tap a paragraph to read from there; long press to save or share it.
 */
export default function ReadAlong({
  open,
  height,
  animatedIndex,
}: {
  open: boolean;
  /** px: the space under the compact player */
  height?: number;
  animatedIndex?: SharedValue<number>;
}) {
  const router = useRouter();
  // Rendered inside the full player, so this is the player sheet
  const { collapse: collapsePlayer } = useBottomSheet();
  const currentlyPlaying = usePlayerStore((s) => s.currentlyPlaying);
  const setIsReadAlong = usePlayerStore((s) => s.setIsReadAlong);
  const { chapter, blocks, blockIndex, setBlockIndex } = usePlayerChapter();
  const createNote = useCreateNote();

  const readerTextSize = READER_TEXT_SIZES[useSettingsStore((s) => s.readerTextSize)];
  // Larger than the reader, still following the text-size setting
  const textStyle = useMemo(
    () => ({
      fontSize: Math.round(readerTextSize.fontSize * READ_ALONG_SCALE),
      lineHeight: Math.round(readerTextSize.lineHeight * READ_ALONG_SCALE),
    }),
    [readerTextSize]
  );

  // Only paragraphs on or near the screen are drawn; scrolling is by paragraph index
  const listRef = useRef<BottomSheetFlatListMethods>(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [following, setFollowing] = useState(true);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Long-pressed paragraph, tied to its chapter so it clears itself when the chapter changes
  const [selection, setSelection] = useState<{ chapterId: string; index: number } | null>(null);
  const chapterId = chapter.data?.id;
  const selected = selection && selection.chapterId === chapterId ? selection.index : null;
  const setSelected = useCallback(
    (index: number | null) =>
      setSelection(index === null || !chapterId ? null : { chapterId, index }),
    [chapterId]
  );

  useEffect(() => () => clearTimeout(resumeTimer.current ?? undefined), []);

  const scrollToBlock = useCallback((index: number, animated: boolean) => {
    listRef.current?.scrollToIndex({ index, animated, viewPosition: FOCUS_LINE });
  }, []);

  // Keep the narrated paragraph on the focus line. The first time for a chapter (sheet just
  // opened, or a new chapter) jump straight there; after that, glide
  const placedChapter = useRef<string | undefined>(undefined);
  useEffect(() => {
    // Hidden: don't follow (and jump straight there again when reopened)
    if (!open) {
      placedChapter.current = undefined;
      return;
    }
    if (!following || !viewportHeight || blockIndex >= blocks.length) return;
    const animated = placedChapter.current === chapterId;
    placedChapter.current = chapterId;
    requestAnimationFrame(() => scrollToBlock(blockIndex, animated));
  }, [open, blockIndex, following, blocks.length, chapterId, viewportHeight, scrollToBlock]);

  // Paragraphs far down haven't been measured yet: get near them by the average height, then
  // place them once drawn
  const handleScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
      setTimeout(() => scrollToBlock(index, false), 120);
    },
    [scrollToBlock]
  );

  const pauseFollowing = () => {
    clearTimeout(resumeTimer.current ?? undefined);
    setFollowing(false);
  };
  const scheduleResume = () => {
    clearTimeout(resumeTimer.current ?? undefined);
    resumeTimer.current = setTimeout(() => setFollowing(true), RESUME_FOLLOW_MS);
  };
  const resumeFollowing = () => {
    clearTimeout(resumeTimer.current ?? undefined);
    setFollowing(true);
  };

  const handlePress = useCallback(
    (index: number) => {
      setSelected(null);
      setBlockIndex(index);
      clearTimeout(resumeTimer.current ?? undefined);
      setFollowing(true);
    },
    [setBlockIndex, setSelected]
  );
  const handleLongPress = useCallback((index: number) => setSelected(index), [setSelected]);

  const selectedText = selected !== null && blocks[selected] ? blockText(blocks[selected]) : '';

  const saveQuote = () => {
    if (!currentlyPlaying || selected === null || !selectedText) return;
    createNote.mutate(
      {
        bookId: currentlyPlaying.id,
        chapter_index: currentlyPlaying.chapterIndex,
        block_index: selected,
        quote: selectedText.slice(0, NOTE_MAX),
      },
      {
        onSuccess: () => toast.success('Saved to Notes'),
        onError: (err) =>
          toast.error('Couldn’t save the quote', { description: errorMessage(err) }),
      }
    );
    setSelected(null);
  };

  const shareQuote = async () => {
    if (!currentlyPlaying || !selectedText) return;
    const by = currentlyPlaying.author.name ? `, ${currentlyPlaying.author.name}` : '';
    setSelected(null);
    try {
      await Share.share({
        message: `“${selectedText}”\n\n— ${capitalizeFirst(currentlyPlaying.name)}${by}`,
      });
    } catch {
      // Share sheet dismissed or unavailable: nothing to do
    }
  };

  // Full screen reading is the reader page, opened at this paragraph
  const openReader = () => {
    if (!currentlyPlaying) return;
    setIsReadAlong(false);
    collapsePlayer();
    router.push({
      pathname: '/reader/[id]',
      params: {
        id: currentlyPlaying.id,
        chapter: currentlyPlaying.chapterIndex,
        block: blockIndex,
      },
    });
  };

  const overlay = (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {/* Soft bottom edge: text fades out instead of being cut by the sheet */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(10,10,10,0)', BG]}
        style={[styles.fade, { bottom: 0, height: 96 }]}
      />

      {selected !== null ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(150)}
          className="absolute bottom-6 flex flex-row items-center gap-2 self-center rounded-full border border-white/10 bg-[#1c1c1c] p-1.5">
          <Pressable
            onPress={saveQuote}
            className="flex flex-row items-center gap-2 rounded-full bg-[#FFCC00] px-4 py-2.5">
            <QuotesIcon color="#0a0a0a" size={18} weight="fill" />
            <Text className="font-promptMedium text-sm text-[#0a0a0a]">Save quote</Text>
          </Pressable>
          <Pressable
            onPress={shareQuote}
            className="flex flex-row items-center gap-2 rounded-full bg-white/10 px-4 py-2.5">
            <ShareNetworkIcon color="#E3E3E3" size={18} />
            <Text className="font-promptRegular text-sm text-[#E3E3E3]">Share</Text>
          </Pressable>
          <Pressable
            onPress={() => setSelected(null)}
            hitSlop={8}
            accessibilityLabel="Cancel"
            className="rounded-full p-2.5">
            <XIcon color="#E3E3E3" size={18} />
          </Pressable>
        </Animated.View>
      ) : (
        !following && (
          <Animated.View
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(150)}
            className="absolute bottom-6 self-center">
            <Pressable
              onPress={resumeFollowing}
              className="flex flex-row items-center gap-2 rounded-full border border-white/10 bg-[#1c1c1c] px-4 py-2.5">
              <ArrowDownIcon color="#FFCC00" size={16} />
              <Text className="font-promptRegular text-sm text-white">Back to current</Text>
            </Pressable>
          </Animated.View>
        )
      )}
    </View>
  );

  const renderBlock = useCallback(
    ({ item, index }: { item: DisplayBlock; index: number }) => (
      <ReadAlongBlock
        block={item}
        index={index}
        active={index === blockIndex}
        selected={index === selected}
        textStyle={textStyle}
        onPress={handlePress}
        onLongPress={handleLongPress}
      />
    ),
    [blockIndex, selected, textStyle, handlePress, handleLongPress]
  );

  // Loading / error / a chapter with no paragraphs
  const status = chapter.isPending ? (
    <ActivityIndicator color="#FFFFFF" className="py-16" />
  ) : chapter.isError ? (
    <View className="flex flex-col items-start gap-2 py-8">
      <Text className="font-promptLight text-sm text-red-400">
        {errorMessage(chapter.error, { 404: "This chapter couldn't be found." })}
      </Text>
      <Pressable onPress={() => chapter.refetch()} hitSlop={12}>
        <Text className="font-promptLight text-sm text-white underline">Try again</Text>
      </Pressable>
    </View>
  ) : !blocks.length ? (
    <Text style={textStyle} className="font-promptLight text-white/85">
      {chapter.data.content_text}
    </Text>
  ) : undefined;

  return (
    <PanelSheet
      title="Read Along"
      open={open}
      height={height ?? '65%'}
      animatedIndex={animatedIndex}
      subtitle={currentlyPlaying?.chapterTitle && capitalizeFirst(currentlyPlaying.chapterTitle)}
      onClose={() => setIsReadAlong(false)}
      onExpand={openReader}
      backgroundComponent={CoverBackground}
      overlay={overlay}
      scrollable={false}>
      <BottomSheetFlatList
        ref={listRef}
        data={blocks}
        keyExtractor={(_block: DisplayBlock, i: number) => `${chapterId}-${i}`}
        renderItem={renderBlock}
        ListHeaderComponent={status}
        ItemSeparatorComponent={ParagraphGap}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
        onScrollBeginDrag={pauseFollowing}
        onScrollEndDrag={scheduleResume}
        onMomentumScrollEnd={() => {
          if (!following) scheduleResume();
        }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        // Room below the last paragraph so it can still reach the focus line
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 12,
          paddingBottom: viewportHeight * 0.6,
        }}
      />
    </PanelSheet>
  );
}

function ParagraphGap() {
  return <View style={{ height: PARAGRAPH_GAP }} />;
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: BG,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  fade: { position: 'absolute', left: 0, right: 0 },
});
