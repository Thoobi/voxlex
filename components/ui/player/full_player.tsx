import Animated, { useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';
import { useBottomSheet } from '@gorhom/bottom-sheet';
import { usePlayerStore } from '@/store/player';
import { capitalizeFirst } from '@/lib/book_text';
import { Text, View, Pressable, useWindowDimensions } from 'react-native';
import {
  CaretDownIcon,
  CrownIcon,
  FastForwardIcon,
  SkipForwardIcon,
  RewindIcon,
  SkipBackIcon,
  PlayIcon,
  PauseIcon,
} from 'phosphor-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ProgressBar } from './progress_bar';
import Essentials from './essentials';
import ReadAlong from './read_along';
import Notes from './notes';

export function FullScreenPlayerUI() {
  const { currentlyPlaying, isPlaying, setIsPlaying, isReadAlong, isNotes } = usePlayerStore();
  const { animatedIndex, collapse } = useBottomSheet();
  const { height: windowHeight } = useWindowDimensions();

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
      className="flex h-full min-h-screen w-full flex-col gap-6 bg-black/95 pt-3">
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
      <View className="flex w-full flex-1 flex-col items-center gap-7 ">
        <View className="flex w-full items-center px-5">
          <Animated.Image
            style={imageStyle}
            source={
              currentlyPlaying?.coverUrl
                ? { uri: currentlyPlaying.coverUrl }
                : require('@/assets/voxlex/test_image.png')
            }
            resizeMode="cover"
            className={`w-full rounded-xl`}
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
            <View className="flex w-full flex-row items-center justify-between px-2">
              <Pressable
                className="rounded-full"
                android_ripple={{
                  color: `rgba(255, 255, 255, 0.2)`,
                  borderless: true,
                  radius: 26,
                  foreground: true,
                }}>
                <SkipBackIcon color="white" size={26} weight="fill" />
              </Pressable>
              <Pressable
                android_ripple={{
                  color: `rgba(255, 255, 255, 0.2)`,
                  borderless: true,
                  radius: 26,
                  foreground: true,
                }}>
                <SkipForwardIcon color="white" size={26} weight="fill" />
              </Pressable>
              <Pressable
                onPress={() => setIsPlaying(!isPlaying)}
                className="rounded-full bg-white/10 p-4"
                android_ripple={{
                  color: `rgba(255, 255, 255, 0.2)`,
                  borderless: true,
                  radius: 32,
                  foreground: true,
                }}>
                {isPlaying ? (
                  <PauseIcon color="#E3E3E3" size={36} weight="fill" />
                ) : (
                  <PlayIcon color="#E3E3E3" size={36} weight="fill" />
                )}
              </Pressable>
              <Pressable
                android_ripple={{
                  color: `rgba(255, 255, 255, 0.2)`,
                  borderless: true,
                  radius: 26,
                  foreground: true,
                }}>
                <SkipForwardIcon color="white" size={26} weight="fill" />
              </Pressable>
              <Pressable
                android_ripple={{
                  color: `rgba(255, 255, 255, 0.2)`,
                  borderless: true,
                  radius: 26,
                  foreground: true,
                }}>
                <SkipForwardIcon color="white" size={26} weight="fill" />
              </Pressable>
            </View>
          </View>
        </View>
      </View>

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
