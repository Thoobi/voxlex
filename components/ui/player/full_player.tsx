import Animated, { useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';
import { useBottomSheet } from '@gorhom/bottom-sheet';
import { Text } from 'react-native';

export function FullScreenPlayerUI() {
  const { animatedIndex } = useBottomSheet();

  const contentStyle = useAnimatedStyle(() => {
    const opacity = interpolate(animatedIndex.value, [0, 0.5], [0, 1], Extrapolation.CLAMP);
    console.log('opacity:', opacity);
    const pointerEvents = animatedIndex.value < 0.2 ? 'none' : 'auto';

    return {
      opacity,
      pointerEvents: pointerEvents as any,
    };
  });

  return (
    <Animated.View style={[contentStyle, { flex: 1 }]} className="flex items-center justify-center">
      <Text className="font-instrument text-base text-white">Full Screen Player UI Goes Here</Text>
    </Animated.View>
  );
}
