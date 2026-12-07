import { MobileAppHeader } from "@aqui-suena/mobile/components/app-header";
import {
  type AsyncLocaleStore,
  detectNativeLocale,
  LocaleProvider,
  loadPersistedLocaleAsync,
  PlaybackProvider,
  type SupportedLocale,
  savePersistedLocaleAsync,
  UiProvider,
} from "@aqui-suena/ui";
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

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

// Device persistence: the manual choice survives app reloads in AsyncStorage.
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

  const handleChange = useCallback((next: SupportedLocale) => {
    setLocale(next);
    void savePersistedLocaleAsync(deviceStore, next);
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <UiProvider queryClient={queryClient}>
        <LocaleProvider locale={locale} onChange={handleChange}>
          <PlaybackProvider>
            <View style={{ flex: 1, backgroundColor: "#0F1720" }}>
              <MobileAppHeader />
              <View style={{ flex: 1 }}>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: "#0F1720" },
                  }}
                />
              </View>
            </View>
          </PlaybackProvider>
        </LocaleProvider>
      </UiProvider>
    </SafeAreaProvider>
  );
}
