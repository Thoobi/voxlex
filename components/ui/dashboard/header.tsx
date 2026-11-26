import { View, Text, Image, Pressable } from 'react-native';
import { MagnifyingGlassIcon } from 'phosphor-react-native';
import Animated, { useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';
import { useUserstore } from '@/store/user';

const handleInitial = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'N/A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

export default function CustomHeader() {
  const username = useUserstore((s) => s.username);
  const pfp = useUserstore((s) => s.pfp);
  return (
    <Animated.View className="flex w-full flex-row items-center justify-between border-b border-b-[#E6E0E91F] bg-black px-5 py-3">
      <View className="flex flex-row items-center gap-3">
        {pfp === null ? (
          <View className="flex h-10 w-10 items-center justify-center rounded-3xl bg-[#2D3FFF]">
            <Text className="font-promptRegular text-sm text-white">{handleInitial(username)}</Text>
          </View>
        ) : (
          <Image source={{ uri: pfp }} className="h-10 w-10 rounded-3xl" />
        )}
      </View>
      <View className="flex flex-row items-center gap-3">
        <Text className=" font-instrument text-[1.5rem] text-white/80" numberOfLines={2}>
          VoxLex
        </Text>
      </View>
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
