import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  FadeIn,
} from 'react-native-reanimated';
import { useBottomSheet } from '@gorhom/bottom-sheet';
import { usePlayerStore } from '@/store/player';
import { capitalizeFirst } from '@/lib/book_text';
import { Text, View, Image, Pressable, ActivityIndicator, useWindowDimensions } from 'react-native';
import {
  CaretDownIcon,
  CrownIcon,
  SkipForwardIcon,
  SkipBackIcon,
  FastForwardIcon,
  RewindIcon,
  PlayIcon,
  PauseIcon,
  type IconProps,
} from 'phosphor-react-native';
import type { ComponentType } from 'react';
import { usePlayerChapter } from '@/hooks/player/chapter_nav';
import { usePlaybackClock } from '@/hooks/player/playback_clock';
import { useNarrationPlayer } from '@/hooks/player/narration_player';
import { useNarrationPreparing } from '@/hooks/player/narration_state';
import { LinearGradient } from 'expo-linear-gradient';
import { ProgressBar } from './progress_bar';
import Essentials from './essentials';
import ReadAlong from './read_along';
import Notes from './notes';

const COVER_FALLBACK = require('@/assets/voxlex/test_image.png');

function ControlButton({
  icon: Icon,
  label,
  onPress,
  disabled,
  size,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  size: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      className={disabled ? 'opacity-30' : ''}
      android_ripple={{
        color: `rgba(255, 255, 255, 0.2)`,
        borderless: true,
        radius: size,
        foreground: true,
      }}>
      <Icon color="white" size={size} weight="fill" />
    </Pressable>
  );
}

/** Previous/next chapter on the outside, previous/next paragraph either side of play. */
function PlayerControls({ compact = false }: { compact?: boolean }) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const preparing = useNarrationPreparing();
  const { hasPrevChapter, hasNextChapter, prevChapter, nextChapter, prevBlock, nextBlock } =
    usePlayerChapter();
  const iconSize = compact ? 22 : 26;
  const playSize = compact ? 28 : 36;

  return (
    <View className="flex w-full flex-row items-center justify-between px-2">
      <ControlButton
        icon={SkipBackIcon}
        label="Previous chapter"
        onPress={prevChapter}
        disabled={!hasPrevChapter}
        size={iconSize}
      />
      <ControlButton
        icon={RewindIcon}
        label="Previous paragraph"
        onPress={prevBlock}
        size={iconSize}
      />
      <Pressable
        onPress={() => setIsPlaying(!isPlaying)}
        accessibilityRole="button"
        accessibilityLabel={
          preparing ? 'Preparing narration, tap to cancel' : isPlaying ? 'Pause' : 'Play'
        }
        className={`rounded-full bg-white/10 ${compact ? 'p-3' : 'p-4'}`}
        android_ripple={{
          color: `rgba(255, 255, 255, 0.2)`,
          borderless: true,
          radius: 32,
          foreground: true,
        }}>
        {preparing ? (
          <View
            style={{ width: playSize, height: playSize }}
            className="items-center justify-center">
            <ActivityIndicator color="#E3E3E3" />
          </View>
        ) : isPlaying ? (
          <PauseIcon color="#E3E3E3" size={playSize} weight="fill" />
        ) : (
          <PlayIcon color="#E3E3E3" size={playSize} weight="fill" />
        )}
      </Pressable>
      <ControlButton
        icon={FastForwardIcon}
        label="Next paragraph"
        onPress={nextBlock}
        size={iconSize}
      />
      <ControlButton
        icon={SkipForwardIcon}
        label="Next chapter"
        onPress={nextChapter}
        disabled={!hasNextChapter}
        size={iconSize}
      />
    </View>
  );
}

/** Narration state while it isn't simply playing: being made, or failed (with a retry). */
function NarrationStatus() {
  const { chapter } = usePlayerChapter();
  const narrationUnavailable = usePlayerStore((s) => s.narrationUnavailable);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const preparing = useNarrationPreparing();
  const status = chapter.data?.tts_status;
  const progress = chapter.data?.tts_progress ?? 0;
  if (narrationUnavailable) return null;

  if (preparing || status === 'queued' || status === 'processing') {
    return (
      <Text className="text-center font-promptLight text-xs text-white/60">
        {progress > 0
          ? `Preparing narration · ${Math.round(progress * 100)}%. It plays as soon as it’s ready.`
          : 'Preparing narration… It plays as soon as it’s ready.'}
      </Text>
    );
  }
  if (status === 'failed') {
    const error = chapter.data?.tts_error ?? '';
    const retryable = !/out of narration credits|isn.t set up correctly/i.test(error);
    return (
      <View className="flex flex-row items-center justify-center gap-3">
        <Text className="flex-shrink font-promptLight text-xs text-red-300/80" numberOfLines={2}>
          {error || 'Narration failed.'}
        </Text>
        {/* A new press of play asks the server again (pointless when out of credits or not set up) */}
        {retryable && (
          <Pressable
            onPress={() => setIsPlaying(true)}
            hitSlop={10}
            className="rounded-full bg-white/10 px-3 py-1">
            <Text className="font-promptRegular text-xs text-white">Try again</Text>
          </Pressable>
        )}
      </View>
    );
  }
  return null;
}

/** Small cover, title and chapter, for when Read Along / Notes covers most of the player. */
function CompactNowPlaying() {
  const currentlyPlaying = usePlayerStore((s) => s.currentlyPlaying);
  const { chapterIndex, total } = usePlayerChapter();
  if (!currentlyPlaying) return null;

  return (
    <Animated.View entering={FadeIn.duration(250)} className="flex w-full flex-col gap-5 px-5">
      <View className="flex flex-row items-center gap-3">
        <Image
          source={currentlyPlaying.coverUrl ? { uri: currentlyPlaying.coverUrl } : COVER_FALLBACK}
          resizeMode="cover"
          className="h-14 w-14 rounded-lg border border-white/20"
        />
        <View className="flex-1">
          <Text className="font-promptMedium text-base text-white" numberOfLines={1}>
            {capitalizeFirst(currentlyPlaying.name)}
          </Text>
          <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
            {total ? `Chapter ${chapterIndex} of ${total}` : `Chapter ${chapterIndex}`}
            {currentlyPlaying.chapterTitle
              ? ` · ${capitalizeFirst(currentlyPlaying.chapterTitle)}`
              : ''}
          </Text>
          {!!currentlyPlaying.author.name && (
            <Text className="font-promptExtraLight text-xs text-white/70" numberOfLines={1}>
              {currentlyPlaying.author.name}
            </Text>
          )}
        </View>
      </View>
      <PlayerControls compact />
      <NarrationStatus />
    </Animated.View>
  );
}

export function FullScreenPlayerUI() {
  const { currentlyPlaying, isReadAlong, isNotes } = usePlayerStore();
  const { animatedIndex, collapse } = useBottomSheet();
  const { height: windowHeight } = useWindowDimensions();
  // Narration keeps playing whether or not Read Along is showing. An estimated reading pace stands
  // in only when the server has no narration at all
  const narrationUnavailable = usePlayerStore((s) => s.narrationUnavailable);
  const { hasAudio } = useNarrationPlayer();
  usePlaybackClock(!hasAudio && narrationUnavailable);
  // Read Along / Notes cover most of the player: shrink it to what still fits above them
  const compact = isReadAlong || isNotes;

  const contentStyle = useAnimatedStyle(() => {
    const opacity = interpolate(animatedIndex.value, [0, 0.3], [0, 1], Extrapolation.CLAMP);

    const pointerEvents = animatedIndex.value < 0.2 ? 'none' : 'auto';
    return {
      opacity,
      pointerEvents: pointerEvents as any,
    };
  });

  const imageStyle = useAnimatedStyle(() => {
    const imageScale = interpolate(animatedIndex.value, [0.2, 0.9], [0.9, 1], Extrapolation.CLAMP);
    const imageOpacity = interpolate(animatedIndex.value, [0.2, 1], [0.3, 1], Extrapolation.CLAMP);
    const imageHeight = windowHeight * 0.44;
    return {
      transform: [{ scale: imageScale }],
      opacity: imageOpacity,
      height: imageHeight,
    };
  });

  return (
    <Animated.View
      style={[contentStyle, { flex: 1, position: 'relative' }]}
      className="flex h-full min-h-screen w-full flex-col gap-6 bg-black pt-3">
      <Pressable
        className="flex self-start px-5"
        onPress={() => collapse()}
        android_ripple={{
          color: `rgba(255, 255, 255, 0.2)`,
          borderless: true,
          radius: 26,
          foreground: true,
        }}>
        <CaretDownIcon color="white" size={26} />
      </Pressable>
      {compact ? (
        <CompactNowPlaying />
      ) : (
        <View className="flex w-full flex-1 flex-col items-center gap-7 ">
          <View className="flex w-full items-center px-5">
            <Animated.Image
              style={imageStyle}
              source={
                currentlyPlaying?.coverUrl ? { uri: currentlyPlaying.coverUrl } : COVER_FALLBACK
              }
              resizeMode="cover"
              className="w-full rounded-xl border border-white/20"
            />
          </View>
          <View className="flex w-full flex-col items-start px-5">
            <Text className="font-promptMedium text-2xl/[120%] text-white" numberOfLines={2}>
              {currentlyPlaying ? capitalizeFirst(currentlyPlaying.name) : ''}
            </Text>
            {!!currentlyPlaying?.chapterTitle && (
              <Text className="font-promptLight text-sm text-white/50" numberOfLines={1}>
                {capitalizeFirst(currentlyPlaying.chapterTitle)}
              </Text>
            )}
            {!!currentlyPlaying?.author.name && (
              <View className="flex flex-row items-start gap-1">
                <Text className="font-promptExtraLight text-base/[100%] text-white">
                  In the voice of
                </Text>
                <Pressable>
                  <Text className="bg- font-promptExtraLight text-base/[110%] text-white">
                    {currentlyPlaying?.author.name}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
          <View className="flex flex-col gap-8">
            <Essentials />
            <View className="flex flex-col gap-8 px-6">
              <ProgressBar />
              <PlayerControls />
              <NarrationStatus />
            </View>
          </View>
        </View>
      )}

      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          paddingHorizontal: 20,
          borderWidth: 0.5,
          borderColor: '#4F4F4F',
        }}>
        <LinearGradient
          colors={['#FFCC00', '#0a0a0a']}
          start={{ x: 0.05, y: 1 }}
          end={{ x: 0.7, y: 0 }}
          className="absolute left-0 right-0 top-0 h-full"
        />
        <View className="flex flex-row items-center justify-end gap-2 py-2.5">
          <CrownIcon color="#E3E3E3" size={20} />
          <Text className="font-promptExtraLight text-base text-white">Get Premium</Text>
        </View>
      </View>
      {isReadAlong && <ReadAlong />}
      {isNotes && <Notes />}
    </Animated.View>
  );
}
