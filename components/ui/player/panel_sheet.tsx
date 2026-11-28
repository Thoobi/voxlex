import { View, Text, Pressable, StyleSheet, type ScrollViewProps } from 'react-native';
import BottomSheet, {
  BottomSheetScrollView,
  type BottomSheetBackgroundProps,
  type BottomSheetScrollViewMethods,
} from '@gorhom/bottom-sheet';
import { useCallback, useMemo, useRef, useState, type FC, type ReactNode, type Ref } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpenIcon, CornersInIcon, CornersOutIcon } from 'phosphor-react-native';
import { useHardwareBack } from '@/hooks/ui/hardware_back';

const HALF = 0;
const FULL = 1;

interface PanelSheetProps {
  title: string;
  subtitle?: string;
  /** Height the sheet opens at. Defaults to half the screen. */
  height?: `${number}%`;
  /** Called when the sheet is dragged closed. */
  onClose: () => void;
  /**
   * When set, the sheet stays at `height` and the header button reads "Open in reader" and
   * calls this instead of going full screen.
   */
  onExpand?: () => void;
  /** Replaces the plain dark background. Keep it a stable component (not an inline function). */
  backgroundComponent?: FC<BottomSheetBackgroundProps>;
  scrollRef?: Ref<BottomSheetScrollViewMethods>;
  /** Extra scroll view props; `contentContainerStyle` is merged over the default padding. */
  scrollViewProps?: Omit<ScrollViewProps, 'children'>;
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
  onClose,
  onExpand,
  backgroundComponent,
  scrollRef,
  scrollViewProps,
  overlay,
  children,
}: PanelSheetProps) {
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => (onExpand ? [height] : [height, '100%']), [height, onExpand]);
  const [sheetIndex, setSheetIndex] = useState(HALF);
  const { top } = useSafeAreaInsets();

  const isFull = sheetIndex === FULL;
  // At its tallest snap point, dragging the content only scrolls it; otherwise scrolling back to
  // the top pulls the sheet down. The header (the handle) still drags the sheet.
  const isAtTop = sheetIndex === snapPoints.length - 1;

  const handleChange = useCallback(
    (index: number) => {
      if (index === -1) {
        onClose();
        return;
      }
      setSheetIndex(index);
    },
    [onClose]
  );

  // Android back closes this sheet before the player under it
  useHardwareBack(() => {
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
      index={HALF}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose
      topInset={top}
      onChange={handleChange}
      enableContentPanningGesture={!isAtTop}
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      handleComponent={renderHandle}
      backgroundComponent={backgroundComponent}
      backgroundStyle={styles.background}>
      <BottomSheetScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        {...scrollViewProps}
        contentContainerStyle={[
          { paddingHorizontal: 24, paddingBottom: 48, gap: 18 },
          scrollViewProps?.contentContainerStyle,
        ]}>
        {children}
      </BottomSheetScrollView>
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
