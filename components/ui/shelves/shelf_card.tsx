import { View, Text, Image, Pressable } from 'react-native';
import { BookOpenIcon } from 'phosphor-react-native';
import type { Shelf } from '@/service/shelves';

interface ShelfCardProps {
  shelf: Shelf;
  width: number;
  onPress: (shelf: Shelf) => void;
}

/** A shelf: tinted card with its emoji, name, count and up to 3 fanned-out covers. */
export default function ShelfCard({ shelf, width, onPress }: ShelfCardProps) {
  const tint = shelf.color ?? '#64748B';
  const coverW = width * 0.34;
  return (
    <Pressable
      onPress={() => onPress(shelf)}
      accessibilityRole="button"
      accessibilityLabel={`${shelf.name}, ${shelf.book_count} books`}
      style={{ width, backgroundColor: `${tint}26`, borderColor: `${tint}55` }}
      className="flex flex-col gap-3 overflow-hidden rounded-2xl border p-3.5">
      {/* Covers fanned like books leaning on a shelf */}
      <View style={{ height: coverW * 1.4 }} className="flex flex-row items-end">
        {shelf.cover_urls.length === 0 ? (
          <View
            style={{ width: coverW, height: coverW * 1.4 }}
            className="items-center justify-center rounded-md bg-white/10">
            <BookOpenIcon size={18} color="#FFFFFF66" />
          </View>
        ) : (
          shelf.cover_urls.slice(0, 3).map((url, i) => (
            <Image
              key={url + i}
              source={{ uri: url }}
              style={{
                width: coverW,
                height: coverW * 1.4,
                marginLeft: i === 0 ? 0 : -coverW * 0.45,
                transform: [{ rotate: `${(i - 1) * 6}deg` }],
                zIndex: 3 - i,
              }}
              className="rounded-md border border-black/40"
            />
          ))
        )}
      </View>
      <View className="flex flex-row items-center gap-2">
        {!!shelf.emoji && <Text className="text-base">{shelf.emoji}</Text>}
        <Text className="flex-1 font-promptMedium text-sm text-white" numberOfLines={1}>
          {shelf.name}
        </Text>
      </View>
      <Text className="-mt-2 font-promptLight text-xs text-white/50">
        {shelf.book_count} {shelf.book_count === 1 ? 'book' : 'books'}
      </Text>
    </Pressable>
  );
}
