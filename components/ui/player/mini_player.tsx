import { useState } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { useBottomSheet } from '@gorhom/bottom-sheet';
import { View, Text, Image, Pressable } from 'react-native';
import { PlayIcon, SkipForwardIcon, PauseIcon } from 'phosphor-react-native';
import Animated, { useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';

export default function CustomMiniPlayerHandle(props: any) {
  const [isPlaying, setIsPlaying] = useState(true);
  const { animatedIndex } = props;
  const { expand } = useBottomSheet();

  const size = 38;
  const strokeWidth = 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (22.3 / 100) * circumference;

  const miniPlayerStyle = useAnimatedStyle(() => {
    const opacity = interpolate(animatedIndex.value, [0, 0.5], [1, 0], Extrapolation.CLAMP);
    const height = interpolate(
      animatedIndex.value,
      [0, 1], // Across the entire upward drag...
      [80, 0], // ...shrink the height to 0!
      Extrapolation.CLAMP
    );
    const pointerEvents = animatedIndex.value > 0.6 ? 'none' : 'auto';
    return {
      opacity,
      height,
      overflow: 'hidden',
      pointerEvents: pointerEvents as any,
    };
  });

  return (
    <Animated.View
      {...props}
      style={[miniPlayerStyle]}
      className="border-t-[0.8px] border-t-[#E6E0E9]/[0.12] bg-black">
      <Pressable
        onPress={() => expand()}
        className="flex flex-row items-center justify-between pr-4">
        {/* Left Side: Image and Title */}
        <View className="flex flex-row items-center gap-3">
          <Image source={require('@/assets/voxlex/test_image.png')} className="h-16 w-24" />
          <Text className="max-w-[140px] font-instrument text-base text-white" numberOfLines={2}>
            The Talking Drum: The book by Lamour
          </Text>
        </View>

        <View className="flex flex-row items-center gap-3 pr-2">
          <Pressable
            style={{ height: size, width: size }}
            className="flex items-center justify-center"
            hitSlop={20}
            onPress={(e) => {
              // Because you already have stopPropagation here,
              // clicking play WON'T expand the sheet! Perfect.
              e.stopPropagation();
              setIsPlaying(!isPlaying);
            }}
            android_ripple={{ color: 'rgba(255, 255, 255, 0.8)', borderless: true, radius: 20 }}>
            <View className="absolute inset-0" pointerEvents="none">
              <Svg width={size} height={size}>
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="rgba(79, 79, 79, 0.46)"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="#2D3FFF"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              </Svg>
            </View>
            {isPlaying ? (
              <PauseIcon color="#D9D9D9" size={20} weight="fill" />
            ) : (
              <PlayIcon color="#D9D9D9" size={20} weight="fill" />
            )}
          </Pressable>

          <Pressable
            className="rounded-full p-2"
            hitSlop={20}
            onPress={(e) => e.stopPropagation()}
            android_ripple={{ color: 'rgba(255, 255, 255, 0.8)', borderless: true, radius: 20 }}>
            <SkipForwardIcon color="#D9D9D9" size={24} weight="fill" />
          </Pressable>
        </View>
      </Pressable>
    </Animated.View>
  );
}
