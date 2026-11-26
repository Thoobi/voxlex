import { View, Text, Pressable } from 'react-native';
import { HeartStraightIcon, QuotesIcon, NoteIcon } from 'phosphor-react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { usePlayerStore } from '@/store/player';

export default function Essentials() {
  const { currentlyPlaying, setIsFavorite, setIsNotes, setIsReadAlong, isNotes, isReadAlong } =
    usePlayerStore();

  const EssentailList = [
    {
      label: 'Add to Favorites',
      icon: HeartStraightIcon,
      active: !!currentlyPlaying?.isFavorite,
    },
    {
      label: 'Read Along',
      icon: QuotesIcon,
      active: isReadAlong,
    },
    {
      label: 'Notes',
      icon: NoteIcon,
      active: isNotes,
    },
  ];

  const handleWeight = (value: boolean) => {
    if (value) {
      return 'fill';
    }
    return 'regular';
  };

  const handleClick = (item: (typeof EssentailList)[0]) => {
    if (item.label === 'Add to Favorites') {
      setIsFavorite(!currentlyPlaying?.isFavorite);
    }
    if (item.label === 'Read Along') {
      setIsReadAlong(!isReadAlong);
    }
    if (item.label === 'Notes') {
      setIsNotes(!isNotes);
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
        {EssentailList.map((item) => (
          <Pressable
            key={item.label}
            className="flex shrink-0 flex-row items-center gap-2 rounded-full bg-white/10 px-3 py-2.5"
            onPress={() => handleClick(item)}>
            <item.icon color="white" size={20} weight={handleWeight(item.active)} />
            <Text
              className={`${item.active ? 'font-promptRegular' : 'font-promptLight'} text-sm text-[#E3E3E3]`}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </BottomSheetScrollView>
    </View>
  );
}
