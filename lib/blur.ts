import { Platform } from 'react-native';
import type { BlurMethod } from 'expo-blur';

/**
 * Real blur on iOS and Android 12+ (API 31). Older Android renders BlurView as a flat translucent
 * layer, so callers fall back to their previous look there.
 */
export const CAN_BLUR = Platform.OS !== 'android' || (Platform.Version as number) >= 31;

/** Android blur method: native blur on API 31+, never the slow path on older devices. */
export const BLUR_METHOD: BlurMethod = 'dimezisBlurViewSdk31Plus';
