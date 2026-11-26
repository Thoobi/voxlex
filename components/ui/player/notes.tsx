import { Text, StyleSheet } from 'react-native';
import BottomSheet, { BottomSheetScrollView, BottomSheetView } from '@gorhom/bottom-sheet';
import { useRef, useMemo } from 'react';
import { NoteInput } from '../custom/note_input';
import { usePlayerStore } from '@/store/player';

export default function Notes() {
  const { setIsNotes } = usePlayerStore();
  const readAlongSheetRef = useRef<BottomSheet>(null);
  const readAlongSnapPoints = useMemo(() => ['60%'], []);

  const handleSheetChanges = (index: number) => {
    if (index === -1) {
      setIsNotes(false);
    }
  };

  return (
    <BottomSheet
      ref={readAlongSheetRef}
      index={0} // Default anchor position (e.g. peek height showing 15% from bottom)
      snapPoints={readAlongSnapPoints}
      backgroundStyle={styles.readAlongBackground}
      enablePanDownToClose={true}
      onChange={handleSheetChanges}
      handleIndicatorStyle={{ backgroundColor: '#A0A0A0', width: 40 }}>
      <BottomSheetView style={{ flex: 1, paddingHorizontal: 16 }}>
        <Text style={styles.readAlongHeader} className="font-promptRegular">
          Notes
        </Text>

        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}>
          <NoteInput />
        </BottomSheetScrollView>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  readAlongBackground: {
    backgroundColor: '#121212',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  readAlongHeader: {
    color: '#FFCC00',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  lyricsTextActive: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 32,
    fontWeight: '600',
    marginBottom: 16,
  },
  lyricsTextUpcoming: {
    color: '#555555',
    fontSize: 22,
    lineHeight: 32,
    fontWeight: '600',
    marginBottom: 16,
  },
  premiumFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    borderWidth: 0.5,
    borderColor: '#4F4F4F',
    zIndex: -1, // Ensures it remains visual background padding layer
  },
});
