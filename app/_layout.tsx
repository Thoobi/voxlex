// eslint-disable-next-line import/no-duplicates
import 'react-native-gesture-handler';
import '../global.css';
import { View, StyleSheet, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useRef, useMemo } from 'react';
import { useColorScheme } from 'nativewind';
import { useAuthstore } from '@/store/auth';
import { Slot, useRouter } from 'expo-router';
import { themes } from '@/components/style/theme';
import * as SplashScreen from 'expo-splash-screen';
import * as NavigationBar from 'expo-navigation-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import AnimatedSplash from '@/components/animations/animatedSplash';
// eslint-disable-next-line import/no-duplicates
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from '@expo-google-fonts/instrument-serif/useFonts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';
import { Prompt_100Thin } from '@expo-google-fonts/prompt/100Thin';
import { Prompt_100Thin_Italic } from '@expo-google-fonts/prompt/100Thin_Italic';
import { Prompt_200ExtraLight } from '@expo-google-fonts/prompt/200ExtraLight';
import { Prompt_200ExtraLight_Italic } from '@expo-google-fonts/prompt/200ExtraLight_Italic';
import { Prompt_300Light } from '@expo-google-fonts/prompt/300Light';
import { Prompt_300Light_Italic } from '@expo-google-fonts/prompt/300Light_Italic';
import { Prompt_400Regular } from '@expo-google-fonts/prompt/400Regular';
import { Prompt_400Regular_Italic } from '@expo-google-fonts/prompt/400Regular_Italic';
import { Prompt_500Medium } from '@expo-google-fonts/prompt/500Medium';
import { Prompt_500Medium_Italic } from '@expo-google-fonts/prompt/500Medium_Italic';
import { Prompt_600SemiBold } from '@expo-google-fonts/prompt/600SemiBold';
import { Prompt_600SemiBold_Italic } from '@expo-google-fonts/prompt/600SemiBold_Italic';
import { Prompt_700Bold } from '@expo-google-fonts/prompt/700Bold';
import { Prompt_700Bold_Italic } from '@expo-google-fonts/prompt/700Bold_Italic';
import { Prompt_800ExtraBold } from '@expo-google-fonts/prompt/800ExtraBold';
import { Prompt_800ExtraBold_Italic } from '@expo-google-fonts/prompt/800ExtraBold_Italic';
import { Prompt_900Black } from '@expo-google-fonts/prompt/900Black';
import { Prompt_900Black_Italic } from '@expo-google-fonts/prompt/900Black_Italic';
import BottomSheet, { BottomSheetModalProvider, BottomSheetView } from '@gorhom/bottom-sheet';
import CustomMiniPlayerHandle from '@/components/ui/current';

const queryClient = new QueryClient();
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isAuthenticated } = useAuthstore();
  const router = useRouter();
  const [animationDone, setAnimationDone] = useState(false);
  const [loaded] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    Prompt_100Thin,
    Prompt_100Thin_Italic,
    Prompt_200ExtraLight,
    Prompt_200ExtraLight_Italic,
    Prompt_300Light,
    Prompt_300Light_Italic,
    Prompt_400Regular,
    Prompt_400Regular_Italic,
    Prompt_500Medium,
    Prompt_500Medium_Italic,
    Prompt_600SemiBold,
    Prompt_600SemiBold_Italic,
    Prompt_700Bold,
    Prompt_700Bold_Italic,
    Prompt_800ExtraBold,
    Prompt_800ExtraBold_Italic,
    Prompt_900Black,
    Prompt_900Black_Italic,
  });

  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => [56, '95%'], []);

  useEffect(() => {
    async function configureNavigationBar() {
      // 1. Set the button icons (Back, Home, Recents) to white
      await NavigationBar.setButtonStyleAsync('light');
    }

    configureNavigationBar();
  }, []);
  const { colorScheme } = useColorScheme();
  const theme = colorScheme === 'dark' ? themes.brand.dark : themes.brand.light;
  console.log('all logs:', isAuthenticated, animationDone, loaded);

  useEffect(() => {
    if (loaded && animationDone) {
      if (isAuthenticated) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/(auth)');
      }
      SplashScreen.hide();
    } else {
      return;
    }
  }, [loaded, router, animationDone, isAuthenticated]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <SafeAreaProvider style={{ flex: 1 }}>
          <StatusBar style="dark" />
          <KeyboardProvider>
            <View style={[{ flex: 1 }, theme]}>
              {!animationDone ? (
                <AnimatedSplash onFinish={() => setAnimationDone(true)} />
              ) : (
                <>
                  <SafeAreaView
                    edges={['top', 'bottom', 'right', 'left']}
                    style={{ flex: 1, backgroundColor: '#000000' }}>
                    <QueryClientProvider client={queryClient}>
                      <Slot />
                    </QueryClientProvider>
                  </SafeAreaView>

                  <BottomSheet
                    ref={bottomSheetRef}
                    index={0}
                    enablePanDownToClose={false}
                    snapPoints={snapPoints}
                    bottomInset={122} // IMPORTANT: Change this number if it overlaps your CustomTabBar!
                    backgroundStyle={{ backgroundColor: 'black' }}
                    handleComponent={CustomMiniPlayerHandle}>
                    <BottomSheetView>
                      <View className="flex items-center justify-center bg-red-400">
                        <Text className="font-instrument text-base text-white">
                          Full Screen Player UI Goes Here
                        </Text>
                      </View>
                    </BottomSheetView>
                  </BottomSheet>
                </>
              )}
            </View>
          </KeyboardProvider>
        </SafeAreaProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
