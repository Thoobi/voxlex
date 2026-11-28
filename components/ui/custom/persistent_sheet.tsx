import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import BottomSheet, {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { Portal } from '@gorhom/portal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_PORTAL_HOST } from '@/constant';
import { useHardwareBack } from '@/hooks/ui/hardware_back';

const CLOSED = -1;
const OPEN = 0;

/**
 * A bottom sheet that's created once and then slid in and out with `open`, drawn above the whole
 * app (tab bar and mini player included).
 *
 * Bottom-sheet *modals* build a new sheet on every open and tear it down on close, which made
 * every popup slow to appear. Keep this mounted (render it after first use, not only while
 * open) and swap its content: give the content a `key` per item so its own state starts fresh.
 */
export function PersistentSheet({
  open,
  onClose,
  snapPoints,
  backdropOpacity = 0.7,
  backgroundColor = '#121212',
  handleColor = '#4F4F4F',
  children,
}: {
  open: boolean;
  /** Called once the sheet is closed (swipe down, backdrop tap, Android back) */
  onClose: () => void;
  snapPoints: string[];
  backdropOpacity?: number;
  backgroundColor?: string;
  handleColor?: string;
  children: ReactNode;
}) {
  const sheetRef = useRef<BottomSheet>(null);
  const { top } = useSafeAreaInsets();
  // Mounted at its first position; after that `open` slides it in and out
  const [initialIndex] = useState(open ? OPEN : CLOSED);

  // Already on its way closed (swiped / backdrop / back): don't restart the close animation
  const closing = useRef(false);
  // Layout effect: the open animation starts before the next frame is drawn, not after it
  useLayoutEffect(() => {
    if (open) {
      closing.current = false;
      sheetRef.current?.snapToIndex(OPEN);
    } else if (!closing.current) {
      sheetRef.current?.close();
    }
  }, [open]);

  useHardwareBack(() => {
    if (!open) return false;
    sheetRef.current?.close();
    return true;
  });

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={OPEN}
        disappearsOnIndex={CLOSED}
        opacity={backdropOpacity}
        pressBehavior="close"
      />
    ),
    [backdropOpacity]
  );

  return (
    <Portal hostName={APP_PORTAL_HOST}>
      <BottomSheet
        ref={sheetRef}
        index={initialIndex}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        enablePanDownToClose
        topInset={top}
        // Report closed as soon as closing starts, not once the animation has finished
        onAnimate={(_from, to) => {
          if (to !== CLOSED) return;
          closing.current = true;
          onClose();
        }}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
        handleIndicatorStyle={{ backgroundColor: handleColor, width: 40 }}>
        {children}
      </BottomSheet>
    </Portal>
  );
}
