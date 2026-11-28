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
import UserAvatar from '@/components/ui/custom/avatar';
import { useMe } from '@/hooks/user/me';
import { usePlayerStore } from '@/store/player';
import { PLAYER_COLLAPSED_HEIGHT } from '@/constant';
import { useHardwareBack } from '@/hooks/ui/hardware_back';

type TabIconProps = { focused: boolean; color: string; size: number };

const glyph =
  (Icon: typeof HouseIcon) =>
  ({ focused, color, size }: TabIconProps) => (
    <Icon color={color} size={size} weight={focused ? 'fill' : 'regular'} />
  );

// Static, so navigating never rebuilds the navigator's options. Only Home shows the header.
const TABS = [
  { name: 'home', label: 'Home', icon: glyph(HouseIcon), header: true },
  { name: 'shelves', label: 'Shelves', icon: glyph(BooksIcon), header: false },
  { name: 'settings', label: 'Settings', icon: glyph(GearSixIcon), header: false },
  // The profile tab shows the user's own avatar, ringed when focused
  {
    name: 'profile',
    label: 'Profile',
    icon: ({ focused, color, size }: TabIconProps) => (
      <UserAvatar size={size + 2} ringColor={focused ? color : undefined} />
    ),
    header: false,
  },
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
      tabBarIcon: (props: { focused: boolean; color: unknown; size: number }) =>
        tab.icon({ ...props, color: props.color as string }),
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
  // While Read Along / Notes is open, drags inside it must not reach the player sheet: scrolling
  // their content back to the top would otherwise collapse the whole player
  const hasPanelOpen = usePlayerStore((s) => s.isReadAlong || s.isNotes);

  // With no player, the sheet index must read as collapsed so the tab bar stays visible
  useEffect(() => {
    if (!hasBook) animatedSheetIndex.value = 0;
  }, [hasBook, animatedSheetIndex]);

  // Android back collapses the open player first (Read Along / Notes, on top of it, close before
  // this), and only then navigates back or leaves the app
  useHardwareBack(() => {
    if (!hasBook || animatedSheetIndex.get() < 0.5) return false;
    bottomSheetRef.current?.collapse();
    return true;
  });

  const renderTabBar = useCallback(
    (props: Parameters<typeof CustomTabBar>[0]) => (
      <CustomTabBar {...props} animatedIndex={animatedSheetIndex} />
    ),
    [animatedSheetIndex]
  );

  // Created once: this layout re-renders when Read Along / Notes open or close, and the
  // navigator (every tab) mustn't redraw with it
  const tabs = useMemo(
    () => (
      <Tabs tabBar={renderTabBar as never} screenOptions={SCREEN_OPTIONS}>
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={TAB_OPTIONS[tab.name]} />
        ))}
      </Tabs>
    ),
    [renderTabBar]
  );
  // A stable component: an inline one is a new component type every render, which rebuilt the
  // whole mini player each time
  const renderHandle = useCallback(
    () => <CustomMiniPlayerHandle animatedIndex={animatedSheetIndex} />,
    [animatedSheetIndex]
  );

  return (
    <View style={{ flex: 1 }}>
      {tabs}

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
            enableContentPanningGesture={!hasPanelOpen}
            snapPoints={snapPoints}
            activeOffsetY={[-9, 9]}
            failOffsetX={[-9, 9]}
            topInset={0}
            backgroundStyle={{ backgroundColor: 'transparent', borderRadius: 0 }}
            handleComponent={renderHandle}>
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
