import { View, Text, StyleSheet } from 'react-native';
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetView,
  useBottomSheet,
} from '@gorhom/bottom-sheet';
import { useRef, useMemo } from 'react';

export default function ReadAlong() {
  const readAlongSheetRef = useRef<BottomSheet>(null);
  const readAlongSnapPoints = useMemo(() => ['20%', '60%'], []);

  return (
    <BottomSheet
      ref={readAlongSheetRef}
      index={0}
      snapPoints={readAlongSnapPoints}
      backgroundStyle={styles.readAlongBackground}
      handleIndicatorStyle={{ backgroundColor: '#A0A0A0', width: 40 }}>
      <BottomSheetView style={{ flex: 1, paddingHorizontal: 24 }}>
        <Text style={styles.readAlongHeader}>Read Along</Text>

        {/* Scrollable list container nested within the child sheet */}
        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}>
          <Text style={styles.lyricsTextActive} className="font-promptLight tracking-tighter">
            {' '}
            This is the active sentence highlighting along with the audio voiceover track.
          </Text>
          <Text style={styles.lyricsTextUpcoming} className="font-">
            The next line follows cleanly beneath the active reading block container elements here.
          </Text>
          <Text style={styles.lyricsTextUpcoming} className="font-instrument">
            Additional script files scroll down comfortably without dragging down the parent
            application views.
          </Text>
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
    zIndex: -1,
  },
});
