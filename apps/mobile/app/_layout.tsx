import { MobileAppHeader } from "@aqui-suena/mobile/components/app-header";
import {
  type AsyncLocaleStore,
  detectNativeLocale,
  getDictionary,
  LocaleProvider,
  loadPersistedLocaleAsync,
  PlaybackProvider,
  type SupportedLocale,
  savePersistedLocaleAsync,
  UiProvider,
} from "@aqui-suena/ui";
import { type AuthSessionClient, AuthSessionProvider } from "@aqui-suena/ui/auth";
import {
  loadPersistedThemeAsync,
  savePersistedThemeAsync,
  type ThemePreference,
} from "@aqui-suena/ui/state";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from "@expo-google-fonts/plus-jakarta-sans";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient } from "@tanstack/react-query";
import { getLocales } from "expo-localization";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useTheme } from "tamagui";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

// Device persistence: the manual choices survive app reloads in AsyncStorage.
const deviceStore: AsyncLocaleStore = AsyncStorage;

function initialNativeLocale(): SupportedLocale {
  return detectNativeLocale(getLocales()[0]?.languageTag);
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const [locale, setLocale] = useState<SupportedLocale>(initialNativeLocale);
  const [theme, setTheme] = useState<ThemePreference>("noche");
  const [authClient, setAuthClient] = useState<AuthSessionClient | null>(null);

  useEffect(() => {
    let active = true;

    // Auth is not needed for the first frame: a macrotask after mount plus a
    // dynamic import keeps the Supabase client off the boot path.
    const timer = setTimeout(() => {
      void import("@aqui-suena/mobile/lib/supabase-auth-client")
        .then(({ createMobileAuthSessionClient }) => {
          if (active) setAuthClient(createMobileAuthSessionClient());
        })
        .catch(() => {});
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!fontsLoaded) {
      return;
    }

    SplashScreen.hide();
  }, [fontsLoaded]);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const persisted = await loadPersistedLocaleAsync(deviceStore);
        if (active && persisted) {
          setLocale(persisted);
        }
      } catch {
        // Keep the detected default: storage errors must never break boot.
      }
    };
    void restore();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const persisted = await loadPersistedThemeAsync(deviceStore);
        if (active && persisted) {
          setTheme(persisted);
        }
      } catch {}
    };
    void restore();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = useCallback((next: SupportedLocale) => {
    setLocale(next);
    void savePersistedLocaleAsync(deviceStore, next);
  }, []);

  const handleThemeChange = useCallback((next: ThemePreference) => {
    setTheme(next);
    void savePersistedThemeAsync(deviceStore, next);
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <UiProvider queryClient={queryClient} theme={theme} onThemeChange={handleThemeChange}>
        <LocaleProvider locale={locale} dictionary={getDictionary(locale)} onChange={handleChange}>
          <PlaybackProvider>
            <AuthSessionProvider client={authClient}>
              <ThemedShell />
            </AuthSessionProvider>
          </PlaybackProvider>
        </LocaleProvider>
      </UiProvider>
    </SafeAreaProvider>
  );
}

function ThemedShell() {
  const theme = useTheme();
  const background = (theme as Record<string, { val?: string } | undefined>).bg?.val ?? "#0F1720";

  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <MobileAppHeader />
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: background },
          }}
        />
      </View>
    </View>
  );
}
