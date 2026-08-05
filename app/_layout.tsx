import '../global.css';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'nativewind';
import { Slot, useRouter } from 'expo-router';
import { colors } from '@/components/style/color';
import { themes } from '@/components/style/theme';
import * as SplashScreen from 'expo-splash-screen';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import AnimatedSplash from '@/components/animations/animatedSplash';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from '@expo-google-fonts/instrument-serif/useFonts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthstore } from '@/store/auth';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';

const queryClient = new QueryClient();
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isAuthenticated } = useAuthstore();
  const router = useRouter();
  const [animationDone, setAnimationDone] = useState(false);
  const [loaded] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
  });

  const { colorScheme } = useColorScheme();
  const theme = colorScheme === 'dark' ? themes.brand.dark : themes.brand.light;
  console.log('all logs:', isAuthenticated, animationDone, loaded);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hide();
    }
  }, [loaded]);

  useEffect(() => {
    if (loaded && animationDone) {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)');
      }
    }
  }, [loaded, animationDone, isAuthenticated, router]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <KeyboardProvider>
          <View style={[{ flex: 1 }, theme]}>
            {!animationDone ? (
              <AnimatedSplash onFinish={() => setAnimationDone(true)} />
            ) : (
              <SafeAreaView
                edges={['top', 'bottom']}
                style={{ flex: 1, backgroundColor: colors.foundations.base.black }}>
                <QueryClientProvider client={queryClient}>
                  <Slot />
                </QueryClientProvider>
              </SafeAreaView>
            )}
          </View>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
