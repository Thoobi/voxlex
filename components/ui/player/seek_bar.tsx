import { useEffect } from 'react';
import { View, Text } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { usePlayerStore } from '@/store/player';
import { usePlayerChapter } from '@/hooks/player/chapter_nav';

const ACCENT = '#FFCC00';
const THUMB = 14;

const clamp01 = (n: number) => {
  'worklet';
  return Math.min(1, Math.max(0, n));
};

/**
 * Position in the current chapter. Drag (or tap) it to move through the chapter: the narrated
 * paragraph, Read Along's highlight and scroll all follow the finger, and the audio jumps there
 * when it's let go.
 */
export function SeekBar() {
  const progress = usePlayerStore((s) => s.chapterProgress);
  const setScrubbing = usePlayerStore((s) => s.setScrubbing);
  const { blocks, blockIndex, setBlockIndex } = usePlayerChapter();
  const count = blocks.length;

  const width = useSharedValue(0);
  const position = useSharedValue(progress);
  const dragging = useSharedValue(false);

  // Follow playback when not being dragged
  useEffect(() => {
    if (!dragging.get()) position.set(withTiming(progress, { duration: 250 }));
  }, [progress, dragging, position]);

  /** The paragraph under the finger */
  const pick = (fraction: number) => {
    if (!count) return;
    const index = Math.min(count - 1, Math.floor(fraction * count));
    if (index !== usePlayerStore.getState().blockIndex) setBlockIndex(index);
  };
  const start = () => setScrubbing(true);
  const finish = () => setScrubbing(false);

  const pan = usePanGesture({
    // Horizontal drags only, so vertical swipes still move the sheets
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onBegin: (e) => {
      'worklet';
      if (!width.get()) return;
      dragging.set(true);
      position.set(clamp01(e.x / width.get()));
      runOnJS(start)();
      runOnJS(pick)(position.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (!width.get()) return;
      position.set(clamp01(e.x / width.get()));
      runOnJS(pick)(position.get());
    },
    onFinalize: () => {
      'worklet';
      if (!dragging.get()) return;
      dragging.set(false);
      runOnJS(finish)();
    },
  });

  const fillStyle = useAnimatedStyle(() => ({ width: position.get() * width.get() }));
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: position.get() * width.get() - THUMB / 2 },
      { scale: withTiming(dragging.get() ? 1.3 : 1, { duration: 120 }) },
    ],
  }));

  return (
    <View className="flex w-full flex-col gap-1.5">
      <GestureDetector gesture={pan}>
        {/* Tall touch area around a thin track */}
        <View
          className="h-7 justify-center"
          onLayout={(e) => width.set(e.nativeEvent.layout.width)}
          accessibilityRole="adjustable"
          accessibilityLabel="Position in chapter"
          accessibilityValue={{ min: 1, max: Math.max(count, 1), now: blockIndex + 1 }}>
          <View className="h-1 w-full overflow-hidden rounded-full bg-white/15">
            <Animated.View
              className="h-full rounded-full"
              style={[{ backgroundColor: ACCENT }, fillStyle]}
            />
          </View>
          <Animated.View
            pointerEvents="none"
            className="absolute rounded-full bg-white"
            style={[{ width: THUMB, height: THUMB, left: 0 }, thumbStyle]}
          />
        </View>
      </GestureDetector>
      <View className="flex flex-row justify-between">
        <Text className="font-promptLight text-[11px] text-white/50">
          {count ? `Paragraph ${blockIndex + 1}` : ''}
        </Text>
        <Text className="font-promptLight text-[11px] text-white/50">
          {count ? `of ${count}` : ''}
        </Text>
      </View>
    </View>
  );
}
