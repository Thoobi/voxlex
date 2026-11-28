import { Pressable, Text } from 'react-native';
import { colors } from '@/components/style/color';
import { useUserstore } from '@/store/user';
import type { IconWeight } from 'phosphor-react-native';
import Animated, {
  useAnimatedStyle,
  useAnimatedProps,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';

interface CustomTabBarProps {
  state: { routes: { key: string; name: string }[]; index: number };
  descriptors: Record<
    string,
    {
      options: {
        title?: string;
        tabBarIcon?: (props: {
          focused: boolean;
          color: string;
          size: number;
          weight: IconWeight;
        }) => React.ReactNode;
      };
    }
  >;
  // expo-router's Tabs (v58+) passes `emitter` + `navigateToTab` instead of `navigation`.
  emitter: { emit: (event: any) => any };
  navigateToTab: (routeKey: string) => void;
  animatedIndex: any;
}

// Fixed height so the bottom sheet's collapsed snap point can sit the mini player right above it.
export const TAB_BAR_HEIGHT = 72;

export default function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  animatedIndex,
}: CustomTabBarProps) {
  const username = useUserstore((s) => s.username);
  const tabBarStyle = useAnimatedStyle(() => {
    if (!animatedIndex) return {};
    const opacity = interpolate(animatedIndex.value, [0, 0.6], [1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(animatedIndex.value, [0, 0.8], [0, 100], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateY }],
    };
  });

  const animatedProps = useAnimatedProps(() => {
    if (!animatedIndex) return { pointerEvents: 'auto' as const };
    return {
      pointerEvents: animatedIndex.value > 0.1 ? ('none' as const) : ('auto' as const),
    };
  });

  return (
    <Animated.View
      animatedProps={animatedProps}
      className="absolute bottom-0 left-0 right-0 flex-row items-center justify-between border-t border-t-[#4F4F4F]/[0.46] bg-black"
      style={[
        {
          zIndex: 99,
          elevation: 99,
          height: TAB_BAR_HEIGHT,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
        },
        tabBarStyle,
      ]}>
      {state.routes.map((route, index) => {
        // The profile tab is labelled with the user's name, under their avatar
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const label =
          route.name === 'profile' && username ? username : (options.title ?? route.name);
        const color = isFocused ? colors.foundations.base.white : colors.foundations.grey[4];

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event?.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            android_ripple={{
              color: `${isFocused ? '' : 'rgba(255, 255, 255, 0.1)'}`,
              borderless: true,
              radius: 32,
              foreground: true,
            }}
            className={`flex-1 flex-col items-center justify-center gap-1 rounded-full`}>
            {options.tabBarIcon?.({
              focused: isFocused,
              color,
              size: 26,
              weight: isFocused ? 'fill' : 'regular',
            })}
            <Text
              className="max-w-[80px] font-promptLight text-sm"
              style={{ color }}
              numberOfLines={1}
              ellipsizeMode="tail">
              {label}
            </Text>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}
