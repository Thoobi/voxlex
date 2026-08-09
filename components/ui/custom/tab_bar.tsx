import { Pressable, Text, View } from 'react-native';
import { colors } from '@/components/style/color';
import type { IconWeight } from 'phosphor-react-native';

// Matches the shape expo-router's <Tabs tabBar={...}> actually passes at
// runtime (backed by @react-navigation/bottom-tabs) — typed locally instead
// of importing BottomTabBarProps, since that package is only a transitive
// dependency here and isn't resolvable as a direct import.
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
  navigation: {
    // react-navigation's real emit()/return types are generics keyed to a
    // fixed event-name union that TS can't unify with a plain-string local
    // type — left as `any` here since we only need to call these two methods.
    emit: (event: any) => any;
    navigate: (name: string) => void;
  };
}

export default function CustomTabBar({ state, descriptors, navigation }: CustomTabBarProps) {
  return (
    <View
      className="flex-row items-center justify-between border-t border-t-[#4F4F4F]/[0.46] bg-black"
      style={{
        // The root layout's SafeAreaView already reserves the bottom safe-area
        // inset around every screen — adding it again here double-counts it
        // and leaves a gap below the bar where that inset's background shows.
        paddingBottom: 12,
        paddingTop: 12,
        // borderTopLeftRadius: 24,
        // borderTopRightRadius: 24,
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -4 },
        // elevation: 8,
      }}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const label = options.title ?? route.name;
        const color = isFocused ? colors.foundations.base.white : colors.foundations.grey[4];

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event?.defaultPrevented) {
            navigation.navigate(route.name);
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
            <Text className="font-promptLight text-sm" style={{ color }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
