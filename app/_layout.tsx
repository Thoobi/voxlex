// eslint-disable-next-line import/no-duplicates
import 'react-native-gesture-handler';
import '@/lib/silence_warnings';
import '../global.css';
import '@/lib/nativewind_interop';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'nativewind';
import '@/store/auth'; // registers the session-ended cleanup
import { useIsAuthenticated } from '@/store/session';
import { queryClient } from '@/lib/query_client';
import {
  Stack,
  useRouter,
  useSegments,
  ThemeProvider,
  DarkTheme,
  type ErrorBoundaryProps,
} from 'expo-router';
import { themes } from '@/components/style/theme';
import * as SplashScreen from 'expo-splash-screen';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import AnimatedSplash from '@/components/animations/animatedSplash';
// eslint-disable-next-line import/no-duplicates
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from '@expo-google-fonts/instrument-serif/useFonts';
import { QueryClientProvider } from '@tanstack/react-query';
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
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { PortalHost } from '@gorhom/portal';
import { APP_PORTAL_HOST } from '@/constant';
import { Toaster } from 'sonner-native';
import { fontvariants } from '@/components/style/fonts';

SplashScreen.preventAutoHideAsync();

// The app is dark-only. Without this, every navigator paints React Navigation's light default
// background behind its screens (visible on the auth screens and during fade transitions).
/**
 * A native stack at the root: the reader, a shelf and the word bank slide in on top of the tabs,
 * which stay alive underneath. (With <Slot />, every page change tore down the whole tab area,
 * player included, and rebuilt it on the way back.)
 */
const ROOT_STACK_OPTIONS = {
  headerShown: false,
  animation: 'slide_from_right',
  contentStyle: { backgroundColor: '#000000' },
} as const;

const navigationTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: '#000000', card: '#000000' },
};

/**
 * Shown instead of a screen that crashed while rendering, so the message is readable on the
 * phone (and copyable) instead of hidden in a dev overlay. Event-handler errors still go to
 * Metro's terminal.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#000000' }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '600' }}>
        Something went wrong
      </Text>
      <Text selectable style={{ color: '#F87171', fontSize: 14, lineHeight: 20 }}>
        {error.message}
      </Text>
      {__DEV__ && !!error.stack && (
        <Text selectable style={{ color: '#FFFFFF66', fontSize: 11, lineHeight: 16 }}>
          {error.stack.split('\n').slice(0, 12).join('\n')}
        </Text>
      )}
      <Pressable
        onPress={retry}
        style={{
          alignSelf: 'flex-start',
          backgroundColor: '#2D3FFF',
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderRadius: 8,
        }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Try again</Text>
      </Pressable>
    </ScrollView>
  );
}

export default function RootLayout() {
  const segments = useSegments();
  const isAuthRoute = segments[0] === '(auth)';

  const router = useRouter();
  // null until the saved tokens are loaded from secure storage (during the splash)
  const isAuthenticated = useIsAuthenticated();
  const [animationDone, setAnimationDone] = useState(false);
  const ready = animationDone && isAuthenticated !== null;

  // Keep the route in sync with auth state: login → tabs, logout / expired session → auth.
  useEffect(() => {
    if (!ready) return;
    if (!isAuthenticated && !isAuthRoute) {
      router.replace('/(auth)');
    } else if (isAuthenticated && isAuthRoute) {
      router.replace('/(tabs)/home');
    }
  }, [ready, isAuthenticated, isAuthRoute, router]);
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

  const { colorScheme } = useColorScheme();
  const theme = colorScheme === 'dark' ? themes.brand.dark : themes.brand.light;

  useEffect(() => {
    if (loaded) {
      SplashScreen.hide();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    // QueryClientProvider is outermost: bottom-sheet modals render at the BottomSheetModalProvider
    // level, so anything below it would be out of reach for queries inside a modal.
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        {/* Theme colour variables sit above BottomSheetModalProvider: bottom-sheet modals render
            at that level, so anything set lower (e.g. bg-primary-6) would be undefined in them. */}
        <View style={[{ flex: 1 }, theme]}>
          {/* SafeAreaProvider above the modal provider too, so modals can read safe-area insets */}
          <SafeAreaProvider style={{ flex: 1 }}>
            <BottomSheetModalProvider>
              <StatusBar style="light" />
              <KeyboardProvider>
                <View style={{ flex: 1 }}>
                  {!ready ? (
                    <AnimatedSplash onFinish={() => setAnimationDone(true)} />
                  ) : (
                    <SafeAreaView
                      edges={['top', 'right', 'left', 'bottom']}
                      style={{ flex: 1, backgroundColor: isAuthRoute ? '#0a0a0a' : '#000000' }}>
                      <ThemeProvider value={navigationTheme}>
                        <Stack screenOptions={ROOT_STACK_OPTIONS}>
                          {/* Signing in / out swaps whole areas: fade, don't slide */}
                          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
                          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                        </Stack>
                      </ThemeProvider>
                    </SafeAreaView>
                  )}
                  {/* In-app overlays (+ menu, long-press menu, shelf editor/picker) render here via
                      <Portal hostName={APP_PORTAL_HOST}>. It's bottom-sheet's provider, so its modals
                      (e.g. the book details sheet) still reach their own host. */}
                  <PortalHost name={APP_PORTAL_HOST} />
                </View>
              </KeyboardProvider>
              {/* App-wide toasts (sonner-native): notices and errors. Last, so they sit on top. */}
              <Toaster
                theme="dark"
                position="top-center"
                duration={3500}
                visibleToasts={3}
                toastOptions={{
                  style: {
                    backgroundColor: '#161616',
                    borderColor: '#E6E0E91F',
                    borderWidth: 1,
                    borderRadius: 14,
                  },
                  titleStyle: { fontFamily: fontvariants.promptMedium, color: '#FFFFFF' },
                  descriptionStyle: { fontFamily: fontvariants.promptLight, color: '#FFFFFFB3' },
                  actionButtonStyle: { backgroundColor: '#2D3FFF', borderRadius: 8 },
                  actionButtonTextStyle: {
                    fontFamily: fontvariants.promptMedium,
                    color: '#FFFFFF',
                  },
                }}
              />
            </BottomSheetModalProvider>
          </SafeAreaProvider>
        </View>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
