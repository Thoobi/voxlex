import { useRef, type ComponentRef } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { View, Text, Image, Pressable, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpenIcon, WarningCircleIcon, ScanIcon } from 'phosphor-react-native';
import type { Book } from '@/service/book/books';
import { capitalizeFirst } from '@/lib/book_text';

interface BookCardProps {
  book: Book;
  /** Card width in px; the cover is 1.4× as tall (book proportions). */
  width: number;
  /** Called for every tap, whatever the status; the parent decides what to do (see useBookPress) */
  onPress?: (book: Book) => void;
  /** Long press, with the card's position on screen (for the lift-out actions overlay). */
  onLongPress?: (book: Book, rect: CardRect) => void;
}

export interface CardRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const COVER_RATIO = 1.4;

export default function BookCard({ book, width, onPress, onLongPress }: BookCardProps) {
  const isReady = book.status === 'ready';
  const ref = useRef<ComponentRef<typeof View>>(null);
  // Press feedback: the card sinks a little while touched
  const pressed = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.get() * 0.05 }],
    opacity: 1 - pressed.get() * 0.15,
  }));

  const handleLongPress = () => {
    ref.current?.measureInWindow((x: number, y: number, w: number, h: number) =>
      onLongPress?.(book, { x, y, width: w, height: h })
    );
  };

  return (
    <Pressable
      ref={ref}
      // Every tap reaches the parent (processing/failed books explain themselves); long press manages
      onPress={onPress ? () => onPress(book) : undefined}
      onPressIn={() => pressed.set(withTiming(1, { duration: 90 }))}
      onPressOut={() => pressed.set(withTiming(0, { duration: 140 }))}
      onLongPress={onLongPress ? handleLongPress : undefined}
      delayLongPress={350}
      disabled={!onPress && !onLongPress}
      style={{ width }}
      android_ripple={{ color: 'rgba(255, 255, 255, 0.1)', foreground: true }}>
      <Animated.View style={pressStyle} className="flex flex-col gap-2">
        <View
          style={{ height: width * COVER_RATIO }}
          className="w-full overflow-hidden rounded-lg border border-base-border">
          {book.cover_url ? (
            <Image source={{ uri: book.cover_url }} className="h-full w-full" resizeMode="cover" />
          ) : (
            <View className="flex h-full w-full items-center justify-center px-3">
              <LinearGradient
                colors={['#424141', '#282727', '#0a0a0a']}
                start={{ x: 0.2, y: 3 }}
                end={{ x: 0.2, y: 0 }}
                className="absolute left-0 right-0 top-0 h-full"
              />
              <BookOpenIcon size={28} color="#4F4F4F" />
            </View>
          )}

          {isReady && book.is_scanned && (
            <View
              accessibilityLabel="Scanned book: some text may be wrong"
              className="absolute left-1.5 top-1.5 flex flex-row items-center gap-1 rounded-full bg-black/75 px-2 py-0.5">
              <ScanIcon size={10} color="#FFCC00" />
              <Text className="font-promptRegular text-[10px] text-[#FFCC00]">Scanned</Text>
            </View>
          )}
          {book.status === 'processing' && (
            <View className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60">
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="font-promptLight text-xs text-white/80">Processing…</Text>
            </View>
          )}
          {book.status === 'failed' && (
            <View className="absolute inset-0 flex items-center justify-center gap-2 bg-black/70 px-3">
              <WarningCircleIcon size={24} color="#ef4444" />
              <Text className="text-center font-promptLight text-xs text-red-400" numberOfLines={3}>
                {book.error || "Couldn't process this book"}
              </Text>
            </View>
          )}
        </View>

        <View className="flex flex-col gap-0.5">
          <Text className="font-promptRegular text-sm text-white" numberOfLines={2}>
            {capitalizeFirst(book.title)}
          </Text>
          {!!book.author && (
            <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
              {book.author}
            </Text>
          )}
          {isReady && book.total_chapters > 0 && (
            <Text className="font-promptLight text-xs text-white/40">
              {book.total_chapters} {book.total_chapters === 1 ? 'chapter' : 'chapters'}
            </Text>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}
