import { Tabs } from 'expo-router';
import CustomTabBar from '@/components/ui/custom/tab_bar';
import { HouseIcon, BooksIcon, GearSixIcon } from 'phosphor-react-native';
import { View, StyleSheet } from 'react-native';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { useSharedValue } from 'react-native-reanimated';
import { useRef, useMemo, useEffect, useCallback } from 'react';
import CustomMiniPlayerHandle from '@/components/ui/player/mini_player';
import { FullScreenPlayerUI } from '@/components/ui/player/full_player';
import CustomHeader from '@/components/ui/dashboard/header';
import { useMe } from '@/hooks/user/me';
import { usePlayerStore } from '@/store/player';
import { PLAYER_COLLAPSED_HEIGHT } from '@/constant';

// Static, so navigating never rebuilds the navigator's options. Only Home shows the header.
const TABS = [
  { name: 'home', label: 'Home', icon: HouseIcon, header: true },
  { name: 'shelves', label: 'Shelves', icon: BooksIcon, header: false },
  { name: 'settings', label: 'Settings', icon: GearSixIcon, header: false },
] as const;

// No fade on tab switches: the new tab shows immediately
const SCREEN_OPTIONS = { animation: 'none' } as const;

const TAB_OPTIONS = Object.fromEntries(
  TABS.map((tab) => [
    tab.name,
    {
      title: tab.label,
      headerShown: tab.header,
      ...(tab.header && { header: () => <CustomHeader /> }),
      tabBarIcon: ({
        focused,
        color,
        size,
      }: {
        focused: boolean;
        color: unknown;
        size: number;
      }) => <tab.icon color={color as string} size={size} weight={focused ? 'fill' : 'regular'} />,
    },
  ])
);

export default function TabsLayout() {
  // Keep the signed-in user's profile fresh (GET /me) while in the app.
  useMe();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => [PLAYER_COLLAPSED_HEIGHT, '100%'], []);
  const animatedSheetIndex = useSharedValue(0);
  // The player only exists while a book is open in the reader
  const hasBook = usePlayerStore((s) => s.currentlyPlaying !== null);

  // With no player, the sheet index must read as collapsed so the tab bar stays visible
  useEffect(() => {
    if (!hasBook) animatedSheetIndex.value = 0;
  }, [hasBook, animatedSheetIndex]);

  const renderTabBar = useCallback(
    (props: Parameters<typeof CustomTabBar>[0]) => (
      <CustomTabBar {...props} animatedIndex={animatedSheetIndex} />
    ),
    [animatedSheetIndex]
  );

  return (
    <View style={{ flex: 1 }}>
      <Tabs tabBar={renderTabBar as never} screenOptions={SCREEN_OPTIONS}>
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={TAB_OPTIONS[tab.name]} />
        ))}
      </Tabs>

      {hasBook && (
        <View
          style={[StyleSheet.absoluteFill, { zIndex: 1, elevation: 1 }]}
          pointerEvents="box-none">
          <BottomSheet
            ref={bottomSheetRef}
            index={0}
            animatedIndex={animatedSheetIndex}
            enableOverDrag={false}
            enableDynamicSizing={false}
            enableContentPanningGesture={true}
            snapPoints={snapPoints}
            activeOffsetY={[-9, 9]}
            failOffsetX={[-9, 9]}
            topInset={0}
            backgroundStyle={{ backgroundColor: 'transparent', borderRadius: 0 }}
            handleComponent={() => <CustomMiniPlayerHandle animatedIndex={animatedSheetIndex} />}>
            <BottomSheetView
              style={{
                flex: 1,
                overflow: 'hidden',
              }}>
              <View>
                <FullScreenPlayerUI />
              </View>
              <CustomMiniPlayerHandle animatedIndex={animatedSheetIndex} />
            </BottomSheetView>
          </BottomSheet>
        </View>
      )}
    </View>
  );
}
