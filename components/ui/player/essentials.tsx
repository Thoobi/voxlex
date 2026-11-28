import { View, Text, Pressable } from 'react-native';
import {
  HeartStraightIcon,
  QuotesIcon,
  NoteIcon,
  BookOpenIcon,
  type Icon,
} from 'phosphor-react-native';
import { BottomSheetScrollView, useBottomSheet } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '@/store/player';

interface EssentialItem {
  key: 'favorite' | 'readAlong' | 'notes' | 'reader';
  /** Shown next to the icon; icon-only pills use it as the accessibility label */
  label: string;
  icon: Icon;
  active: boolean;
  iconOnly?: boolean;
}

export default function Essentials() {
  const router = useRouter();
  // Rendered inside the full player, so this is the player sheet
  const { collapse: collapsePlayer } = useBottomSheet();
  const currentlyPlaying = usePlayerStore((s) => s.currentlyPlaying);
  const isNotes = usePlayerStore((s) => s.isNotes);
  const isReadAlong = usePlayerStore((s) => s.isReadAlong);
  const setIsFavorite = usePlayerStore((s) => s.setIsFavorite);
  const setIsNotes = usePlayerStore((s) => s.setIsNotes);
  const setIsReadAlong = usePlayerStore((s) => s.setIsReadAlong);

  const items: EssentialItem[] = [
    {
      key: 'favorite',
      label: currentlyPlaying?.isFavorite ? 'Remove from favorites' : 'Add to favorites',
      icon: HeartStraightIcon,
      active: !!currentlyPlaying?.isFavorite,
      iconOnly: true,
    },
    { key: 'readAlong', label: 'Read Along', icon: QuotesIcon, active: isReadAlong },
    { key: 'notes', label: 'Notes', icon: NoteIcon, active: isNotes },
    { key: 'reader', label: 'Open in reader', icon: BookOpenIcon, active: false },
  ];

  // The reader page, at the chapter and paragraph the player is on
  const openReader = () => {
    if (!currentlyPlaying) return;
    collapsePlayer();
    router.push({
      pathname: '/reader/[id]',
      params: {
        id: currentlyPlaying.id,
        chapter: currentlyPlaying.chapterIndex,
        // Read at press time, not subscribed: it changes every paragraph while playing
        block: usePlayerStore.getState().blockIndex,
      },
    });
  };

  const handlePress = (item: EssentialItem) => {
    switch (item.key) {
      case 'favorite':
        setIsFavorite(!currentlyPlaying?.isFavorite);
        break;
      case 'readAlong':
        setIsReadAlong(!isReadAlong);
        break;
      case 'notes':
        setIsNotes(!isNotes);
        break;
      case 'reader':
        openReader();
        break;
    }
  };

  return (
    <View className="w-full">
      <BottomSheetScrollView
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          alignItems: 'center',
          gap: 12,
          paddingLeft: 20,
          paddingRight: 32,
        }}>
        {items.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: item.active }}
            className={`flex shrink-0 flex-row items-center gap-2 rounded-full bg-white/10 py-2.5 ${
              item.iconOnly ? 'px-2.5' : 'px-3'
            }`}
            onPress={() => handlePress(item)}>
            <item.icon color="white" size={20} weight={item.active ? 'fill' : 'regular'} />
            {!item.iconOnly && (
              <Text
                className={`${item.active ? 'font-promptRegular' : 'font-promptLight'} text-sm text-[#E3E3E3]`}>
                {item.label}
              </Text>
            )}
          </Pressable>
        ))}
      </BottomSheetScrollView>
    </View>
  );
}
