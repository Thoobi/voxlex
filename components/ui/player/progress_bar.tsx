import { usePlayerStore } from '@/store/player';
import { useMemo } from 'react';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { View } from 'react-native';

const BAR_COUNT = 24;
const MIN_HEIGHT = 14;
const MAX_HEIGHT = 40;

function Bar({
  animateIndexValue,
  height,
  progressPercent,
  index,
}: {
  animateIndexValue: number;
  height: number;
  progressPercent: number;
  index: number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const barProgress = (index / BAR_COUNT) * 100;
    const isActive = progressPercent >= barProgress;
    return {
      backgroundColor: withTiming(isActive ? '#3b82f6' : '#d1d5db', { duration: 200 }),
    };
  });

  return <Animated.View style={[{ height, width: 2.5, borderRadius: 999 }, animatedStyle]} />;
}

export function ProgressBar() {
  const { animateIndexValue } = usePlayerStore();
  const { currentlyPlaying } = usePlayerStore();
  const progressPercent = currentlyPlaying?.progress ?? 0;

  // random heights generated once per mount, stable across re-renders
  const heights = useMemo(
    () =>
      Array.from(
        { length: BAR_COUNT },
        () => Math.floor(Math.random() * (MAX_HEIGHT - MIN_HEIGHT)) + MIN_HEIGHT
      ),
    []
  );

  return (
    <View className="w-full flex-row items-center justify-between px-5">
      {heights.map((h, i) => (
        <Bar
          key={i}
          index={i}
          progressPercent={progressPercent}
          animateIndexValue={animateIndexValue}
          height={h}
        />
      ))}
    </View>
  );
}
