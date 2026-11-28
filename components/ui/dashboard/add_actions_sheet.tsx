import { FAB_STYLE, FAB_SIZE, FabBackground } from '@/components/ui/custom/fab_style';
import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { BlurView } from 'expo-blur';
import { BLUR_METHOD, CAN_BLUR } from '@/lib/blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable, StyleSheet, BackHandler, useWindowDimensions } from 'react-native';
import { Portal } from '@gorhom/portal';
import { APP_PORTAL_HOST } from '@/constant';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  FileArrowUpIcon,
  LinkIcon,
  CameraIcon,
  ClipboardTextIcon,
  PlusIcon,
  type Icon,
} from 'phosphor-react-native';

export type AddAction = 'upload' | 'link' | 'scan' | 'paste';

interface ActionItem {
  id: AddAction;
  label: string;
  description: string;
  icon: Icon;
  /** Flip to true when the feature ships; unavailable items show as "Soon" and can't be tapped. */
  available: boolean;
}

const ACTIONS: ActionItem[] = [
  {
    id: 'upload',
    label: 'Upload a book',
    description: 'EPUB or PDF from your device',
    icon: FileArrowUpIcon,
    available: true,
  },
  {
    id: 'link',
    label: 'Import from a link',
    description: 'An article or ebook from a URL',
    icon: LinkIcon,
    available: false,
  },
  {
    id: 'scan',
    label: 'Scan printed pages',
    description: 'Turn paper into audio',
    icon: CameraIcon,
    available: false,
  },
  {
    id: 'paste',
    label: 'Paste text',
    description: 'Listen to anything you copy',
    icon: ClipboardTextIcon,
    available: false,
  },
];

// Matches the + button on the home screen, which this overlay sits on top of.
const FAB_RIGHT = 20;
const ICON_SIZE = 48;
// Vertical distance between rows. Rows stack in a straight column above the +.
const ROW_SPACING = 68;
// Eased (no spring), so nothing bounces
const OPEN_TIMING = { duration: 220, easing: Easing.out(Easing.cubic) };
const STAGGER_MS = 45;
// Dim over the blurred screen, so the menu reads clearly. Without blur (older Android) it's darker.
const BACKDROP_OPACITY = CAN_BLUR ? 0.45 : 0.9;

interface AddActionsSheetProps {
  /** Render only while open; the menu animates in on mount. */
  onClose: () => void;
  onSelect: (action: AddAction) => void;
  /** Distance of the + button from the bottom of the screen. */
  fabBottom: number;
  /** The screen to blur behind the menu: a BlurTargetView's ref (needed on Android). */
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
}

export default function AddActionsSheet({
  onClose,
  onSelect,
  fabBottom: fabBottomInApp,
  blurTarget,
}: AddActionsSheetProps) {
  const { width: screenWidth } = useWindowDimensions();
  // The overlay fills the whole window (behind the navigation bar), but the home screen's + is
  // positioned above it by the app's SafeAreaView. Add the inset so the × sits exactly on the +.
  const { bottom: bottomInset, right: rightInset } = useSafeAreaInsets();
  const fabBottom = fabBottomInApp + bottomInset;
  const fabRight = FAB_RIGHT + rightInset;
  const progress = useSharedValue(0);
  const [blurReady, setBlurReady] = useState(false);

  // Rendered through a portal in the app's own window (not a native Modal, which takes a few
  // frames to appear on Android), so it's on screen right away: start opening on mount.
  useEffect(() => {
    // The blur starts once the menu is open: setting it up on Android is costly, and doing it at
    // the same time as the open animation made the menu slow to appear
    progress.set(
      withTiming(1, OPEN_TIMING, (done) => {
        if (done) runOnJS(setBlurReady)(true);
      })
    );
  }, [progress]);

  // Animate out, then tell the parent (which unmounts us).
  const dismiss = (then: () => void) => {
    progress.set(
      // Ease-out: the × starts turning back immediately (ease-in felt like a delay)
      withTiming(0, { duration: 160, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) runOnJS(then)();
      })
    );
  };

  // Android back button closes the menu
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss(onClose);
      return true;
    });
    return () => sub.remove();
  });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  // + → ×: a clean 45° turn, the same curve forwards and back
  const fabIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(progress.get(), [0, 1], [0, 45], 'clamp')}deg` }],
  }));

  const fabCenterRight = fabRight + FAB_SIZE / 2;
  const maxRowWidth = screenWidth - fabCenterRight - 16;

  return (
    <Portal hostName={APP_PORTAL_HOST}>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          {CAN_BLUR && blurReady && (
            <Animated.View entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
              <BlurView
                blurTarget={blurTarget}
                blurMethod={BLUR_METHOD}
                intensity={60}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )}
          <Pressable
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: `rgba(0, 0, 0, ${BACKDROP_OPACITY})` },
            ]}
            onPress={() => dismiss(onClose)}
            accessibilityLabel="Close menu"
          />
          <Text
            className="absolute font-instrument text-3xl text-white"
            style={{
              right: fabRight,
              bottom: fabBottom + FAB_SIZE + ROW_SPACING * ACTIONS.length + 24,
            }}>
            Add to library
          </Text>
        </Animated.View>

        {ACTIONS.map((action, i) => (
          <ActionRow
            key={action.id}
            action={action}
            index={i}
            progress={progress}
            bottom={fabBottom + FAB_SIZE / 2 - ICON_SIZE / 2 + ROW_SPACING * (i + 1)}
            right={fabCenterRight - ICON_SIZE / 2}
            maxWidth={maxRowWidth}
            onPress={() => dismiss(() => onSelect(action.id))}
          />
        ))}

        {/* Stands in for the + button while open; turns into an × */}
        <Animated.View style={{ position: 'absolute', right: fabRight, bottom: fabBottom }}>
          <Pressable
            onPress={() => dismiss(onClose)}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            style={FAB_STYLE}>
            <FabBackground />
            <Animated.View style={fabIconStyle}>
              <PlusIcon size={22} color="#FFFFFF" weight="bold" />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </View>
    </Portal>
  );
}

interface ActionRowProps {
  action: ActionItem;
  index: number;
  progress: SharedValue<number>;
  bottom: number;
  right: number;
  maxWidth: number;
  onPress: () => void;
}

function ActionRow({ action, index, progress, bottom, right, maxWidth, onPress }: ActionRowProps) {
  const height = ROW_SPACING * (index + 1);
  const restOpacity = action.available ? 1 : 0.55;

  // Each row lags the one below it, so the list unrolls outward from the +.
  const row = useSharedValue(0);
  useEffect(() => {
    row.set(withDelay(index * STAGGER_MS, withTiming(1, OPEN_TIMING)));
  }, [row, index]);

  const style = useAnimatedStyle(() => {
    const t = Math.min(row.get(), progress.get());
    return {
      opacity: interpolate(t, [0, 0.6, 1], [0, 0.6 * restOpacity, restOpacity], 'clamp'),
      transform: [
        // Start tucked into the + button, then slide straight up to its place in the column
        { translateY: interpolate(t, [0, 1], [height, 0]) },
        { scale: interpolate(t, [0, 1], [0.4, 1]) },
      ],
    };
  });

  const ActionIcon = action.icon;
  return (
    <Animated.View style={[{ position: 'absolute', bottom, right, maxWidth }, style]}>
      <Pressable
        disabled={!action.available}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        accessibilityState={{ disabled: !action.available }}
        className="flex flex-row items-center gap-3">
        <View className="flex flex-shrink flex-col items-end gap-0.5">
          <View className="flex flex-row items-center gap-2">
            {!action.available && (
              <View className="rounded-full bg-white/10 px-2 py-0.5">
                <Text className="font-promptRegular text-[10px] text-white/70">Soon</Text>
              </View>
            )}
            <Text className="font-promptRegular text-sm text-white" numberOfLines={1}>
              {action.label}
            </Text>
          </View>
          <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
            {action.description}
          </Text>
        </View>
        <View
          style={{ width: ICON_SIZE, height: ICON_SIZE }}
          className="items-center justify-center rounded-full border border-white/15 bg-white/10">
          <ActionIcon size={22} color="#FFFFFF" />
        </View>
      </Pressable>
    </Animated.View>
  );
}
