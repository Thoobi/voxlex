import { StyleSheet, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const FAB_SIZE = 48;

/**
 * The floating + button look, shared by the home screen button and the actions menu's ×
 * (which stands in for it while open). Plain styles, not classes, so they can't be lost.
 * Put <FabBackground /> as the button's first child for the gradient.
 */
export const FAB_STYLE: ViewStyle = {
  width: FAB_SIZE,
  height: FAB_SIZE,
  borderRadius: FAB_SIZE / 2,
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  // Same subtle edge as the auth cards (base-border)
  borderWidth: 1,
  borderColor: '#E6E0E91F',
};

/** The auth cards' gradient, filling the button. */
export function FabBackground() {
  return (
    <LinearGradient
      colors={['#424141', '#282727', '#0a0a0a']}
      start={{ x: 0.2, y: 3 }}
      end={{ x: 0.2, y: 0 }}
      style={StyleSheet.absoluteFill}
    />
  );
}
