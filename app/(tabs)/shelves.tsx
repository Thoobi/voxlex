import { View, Text } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { useRef } from 'react';

export default function Shelves() {
  const bottomSheetRef = useRef<BottomSheet>(null);
  console.log('here: the Tab index');
  return (
    <View>
      <Text>Hello Shelves</Text>
      <BottomSheet
        ref={bottomSheetRef}
        index={0}
        snapPoints={[150, '100%']} // Made it 150 temporarily so it's super obvious
        backgroundStyle={{ backgroundColor: 'red' }} // Bright red to stand out
      >
        <View style={{ flex: 1, backgroundColor: 'blue' }}>
          <Text style={{ color: 'black', fontSize: 24 }}>IF YOU SEE THIS, REANIMATED WORKS</Text>
        </View>
      </BottomSheet>
    </View>
  );
}
