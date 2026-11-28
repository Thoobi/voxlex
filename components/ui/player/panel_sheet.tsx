import { View, Text, Pressable, StyleSheet } from 'react-native';
import BottomSheet, {
  BottomSheetScrollView,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpenIcon, CornersInIcon, CornersOutIcon } from 'phosphor-react-native';
import { useHardwareBack } from '@/hooks/ui/hardware_back';
import type { SharedValue } from 'react-native-reanimated';

const CLOSED = -1;
const HALF = 0;
const FULL = 1;

interface PanelSheetProps {
  title: string;
  subtitle?: string;
  /** Height the sheet opens at: px, or a share of the screen. Defaults to half the screen. */
  height?: number | `${number}%`;
  /** Follows the sheet's position (-1 closed … 0 open), for animating what's behind it */
  animatedIndex?: SharedValue<number>;
  /** Shown or slid away. The sheet stays mounted either way, so toggling is just the animation. */
  open: boolean;
  /** Called when the sheet is dragged closed. */
  onClose: () => void;
  /**
   * When set, the sheet stays at `height` and the header button reads "Open in reader" and
   * calls this instead of going full screen.
   */
  onExpand?: () => void;
  /** Replaces the plain dark background. Keep it a stable component (not an inline function). */
  backgroundComponent?: FC<BottomSheetBackgroundProps>;
  /**
   * false: `children` is the sheet's own scrolling list (a BottomSheetFlatList), used as is.
   * Default: `children` is wrapped in a padded scroll view.
   */
  scrollable?: boolean;
  /** Drawn over the scrolling content (fades, floating buttons). Position it absolutely. */
  overlay?: ReactNode;
  children: ReactNode;
}

/**
 * A sheet over the full player (Read Along, Notes). Opens at `height` and can go full screen
 * with the header button or by dragging, unless `onExpand` takes over the button.
 */
export function PanelSheet({
  title,
  subtitle,
  height = '50%',
  animatedIndex,
  open,
  onClose,
  onExpand,
  backgroundComponent,
  scrollable = true,
  overlay,
  children,
}: PanelSheetProps) {
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => (onExpand ? [height] : [height, '100%']), [height, onExpand]);
  const [sheetIndex, setSheetIndex] = useState(open ? HALF : CLOSED);
  // Mounted at its first position; after that, `open` slides it in and out
  const [initialIndex] = useState(open ? HALF : CLOSED);
  // Already on its way closed (dragged down / back): don't restart the close animation
  const closing = useRef(false);
  // Layout effect: the open animation starts before the next frame is drawn, not after it
  useLayoutEffect(() => {
    if (open) {
      closing.current = false;
      sheetRef.current?.snapToIndex(HALF);
    } else if (!closing.current) {
      sheetRef.current?.close();
    }
  }, [open]);
  const { top } = useSafeAreaInsets();

  const isFull = sheetIndex === FULL;
  // At its tallest snap point, dragging the content only scrolls it; otherwise scrolling back to
  // the top pulls the sheet down. The header (the handle) still drags the sheet.
  const isAtTop = sheetIndex === snapPoints.length - 1;

  const handleChange = useCallback((index: number) => setSheetIndex(index), []);
  // Report closed as soon as the sheet starts closing, not once the animation has finished, so
  // the player's Read Along / Notes buttons update straight away
  const handleAnimate = useCallback(
    (_from: number, to: number) => {
      if (to !== CLOSED) return;
      closing.current = true;
      onClose();
    },
    [onClose]
  );

  // Android back closes this sheet before the player under it
  useHardwareBack(() => {
    if (!open) return false;
    sheetRef.current?.close();
    return true;
  });

  const handleExpandPress = () =>
    onExpand ? onExpand() : sheetRef.current?.snapToIndex(isFull ? HALF : FULL);

  const renderHandle = () => (
    <View className="pt-2.5">
      <View className="mb-3 h-1 w-10 self-center rounded-full bg-[#A0A0A0]" />
      <View className="flex flex-row items-center justify-between gap-3 px-6 pb-3">
        <View className="flex-1">
          <Text className="font-promptMedium text-lg text-[#FFCC00]">{title}</Text>
          {!!subtitle && (
            <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        <Pressable
          onPress={handleExpandPress}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={
            onExpand ? 'Open in reader' : isFull ? 'Exit full screen' : 'Full screen'
          }
          className={`flex flex-row items-center gap-1.5 rounded-full bg-white/10 ${
            onExpand ? 'py-2 pl-2.5 pr-3' : 'p-2'
          }`}
          android_ripple={{
            color: 'rgba(255, 255, 255, 0.2)',
            borderless: true,
            radius: 22,
            foreground: true,
          }}>
          {onExpand ? (
            <>
              <BookOpenIcon color="#E3E3E3" size={18} />
              <Text className="font-promptRegular text-xs text-[#E3E3E3]">Open in reader</Text>
            </>
          ) : isFull ? (
            <CornersInIcon color="#E3E3E3" size={20} />
          ) : (
            <CornersOutIcon color="#E3E3E3" size={20} />
          )}
        </Pressable>
      </View>
    </View>
  );

  return (
    <BottomSheet
      ref={sheetRef}
      index={initialIndex}
      animatedIndex={animatedIndex}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose
      topInset={top}
      onChange={handleChange}
      onAnimate={handleAnimate}
      enableContentPanningGesture={!isAtTop}
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      handleComponent={renderHandle}
      backgroundComponent={backgroundComponent}
      backgroundStyle={styles.background}>
      {scrollable ? (
        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48, gap: 18 }}>
          {children}
        </BottomSheetScrollView>
      ) : (
        children
      )}
      {overlay}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: '#121212',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});
