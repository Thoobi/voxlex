import { Text, Pressable } from 'react-native';
import { MagnifyingGlassIcon } from 'phosphor-react-native';
import Animated from 'react-native-reanimated';

export default function CustomHeader() {
  return (
    <Animated.View className="flex w-full flex-row items-center justify-between border-b border-b-[#E6E0E91F] bg-black px-5 py-3">
      <Text className="font-instrument text-2xl text-white" numberOfLines={1}>
        VoxLex
      </Text>
      <Pressable
        hitSlop={24}
        android_ripple={{
          color: ` rgba(255, 255, 255, 0.1)`,
          borderless: true,
          radius: 22,
          foreground: true,
        }}>
        <MagnifyingGlassIcon color="#fff" size={24} />
      </Pressable>
    </Animated.View>
  );
}
