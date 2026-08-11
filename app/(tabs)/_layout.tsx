import { Tabs } from 'expo-router';
import { useAuthstore } from '@/store/auth';
import CustomTabBar from '@/components/ui/custom/tab_bar';
import { type IconWeight, HouseIcon, BooksIcon, UserCircleIcon } from 'phosphor-react-native';
import { View, StyleSheet } from 'react-native';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { useSharedValue } from 'react-native-reanimated';
import { useState, useRef, useMemo } from 'react';
import CustomMiniPlayerHandle from '@/components/ui/player/mini_player';
import { FullScreenPlayerUI } from '@/components/ui/player/full_player';

export default function TabsLayout() {
  const { username } = useAuthstore();
  const [isFullScreen, setIsFullScreen] = useState(false);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => [130, '100%'], []);
  const animatedSheetIndex = useSharedValue(0);

  const TabData = [
    { name: 'home', label: 'Home', icon: HouseIcon },
    { name: 'shelves', label: 'Shelves', icon: BooksIcon },
    { name: 'profile', label: `${username}`, icon: UserCircleIcon },
  ];

  const handleSheetChanges = (index: number) => {
    setIsFullScreen(index === 1);
  };

  console.log('fullscreen:', isFullScreen);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} animatedIndex={animatedSheetIndex} />}
        screenOptions={{ headerShown: false, animation: 'fade' }}>
        {TabData.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.label,
              tabBarIcon: ({
                color,
                size,
                weight,
              }: {
                focused: boolean;
                color: string;
                size: number;
                weight?: IconWeight;
              }) => <tab.icon color={color} size={size} weight={weight ?? 'regular'} />,
            }}
          />
        ))}
      </Tabs>

      <View
        style={[StyleSheet.absoluteFillObject, { zIndex: 1, elevation: 1 }]}
        pointerEvents="box-none">
        <BottomSheet
          ref={bottomSheetRef}
          index={0}
          animatedIndex={animatedSheetIndex}
          enablePanDownToClose={false}
          enableOverDrag={false}
          enableDynamicSizing={false}
          snapPoints={snapPoints}
          topInset={0}
          backgroundStyle={{ backgroundColor: 'grey', borderRadius: 0 }}
          handleComponent={() => null}
          onChange={() => {
            handleSheetChanges(animatedSheetIndex.value);
          }}>
          <BottomSheetView
            style={{
              flex: 1,
              overflow: 'hidden',
            }}>
            <View style={StyleSheet.absoluteFillObject}>
              <FullScreenPlayerUI />
            </View>
            <CustomMiniPlayerHandle animatedIndex={animatedSheetIndex} />
          </BottomSheetView>
        </BottomSheet>
      </View>
    </View>
  );
}
