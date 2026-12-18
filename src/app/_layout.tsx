import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useSettings } from '@/store/settings';
import { Palette, useScheme } from '@/theme';

export default function RootLayout() {
  const preference = useSettings((s) => s.colorScheme);
  useEffect(() => {
    // Apply the user's choice to the whole app, including native tab bar and headers.
    // Not implemented by react-native-web; native platforms only.
    if (typeof Appearance.setColorScheme !== 'function') return;
    Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
  }, [preference]);

  const scheme = useScheme();
  const colors = Palette[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="game/[id]"
            // iOS 26 makes stack headers transparent by default, so the game content would start under the
            // header and the header would swallow taps on the top rank of the board. Keep it opaque here.
            options={{ title: 'Game', headerTransparent: false }}
          />
          <Stack.Screen name="review/[id]" options={{ title: 'Game review', headerTransparent: false }} />
          <Stack.Screen name="new-game" options={{ presentation: 'modal', title: 'New game' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="about" options={{ title: 'About' }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
