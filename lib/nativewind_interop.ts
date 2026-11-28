import { cssInterop } from 'nativewind';
import { LinearGradient } from 'expo-linear-gradient';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';

// NativeWind only maps `className` → `style` for React Native's own components. Third-party
// components must be registered, otherwise their className is silently ignored.
cssInterop(LinearGradient, { className: 'style' });
cssInterop(BottomSheetTextInput, { className: 'style' });
