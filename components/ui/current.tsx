import { View, Text, Image, Pressable } from 'react-native';
import { useState } from 'react';
import { PlayIcon, SkipForwardIcon, PauseIcon } from 'phosphor-react-native';
import Svg, { Circle } from 'react-native-svg';

export default function CustomMiniPlayerHandle(props: any) {
  const [isPlaying, setIsPlaying] = useState(true);

  const size = 38;
  const strokeWidth = 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (22.3 / 100) * circumference; // 22.3% progress
  return (
    <View
      {...props} // 2. Spread the bottom sheet props so its internal gesture system knows this is the handle
      className="flex flex-row items-center justify-between border-t-[0.8px] border-t-[#E6E0E9]/[0.12] bg-black pr-4">
      {/* Left Side: Image and Title */}
      <View className="flex flex-row items-center gap-3">
        <Image
          source={require('@/assets/voxlex/test_image.png')}
          className="h-16 w-20 rounded-md"
        />
        <Text className="max-w-[140px] font-instrument text-base text-white" numberOfLines={2}>
          The Talking Drum: The book by Lamour
        </Text>
      </View>

      {/* Right Side: Playback Controls */}
      <View className="flex flex-row items-center gap-3 pr-2">
        {/* Circular Play/Pause Button */}
        <Pressable
          style={{ height: size, width: size }}
          className="flex items-center justify-center"
          hitSlop={20}
          onPress={(e) => {
            e.stopPropagation(); // Prevents the sheet from dragging when you just want to pause
            setIsPlaying(!isPlaying);
          }}>
          <View className="absolute inset-0" pointerEvents="none">
            <Svg width={size} height={size}>
              {/* Background Gray Track */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="rgba(79, 79, 79, 0.46)"
                strokeWidth={strokeWidth}
                fill="transparent"
              />
              {/* Blue Progress Track */}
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

        {/* Skip Button */}
        <Pressable
          className="rounded-full p-2"
          hitSlop={20}
          onPress={(e) => e.stopPropagation()} // Prevents dragging
          android_ripple={{ color: 'rgba(255, 255, 255, 0.2)', borderless: true, radius: 20 }}>
          <SkipForwardIcon color="#D9D9D9" size={24} weight="fill" />
        </Pressable>
      </View>
    </View>
  );
}
