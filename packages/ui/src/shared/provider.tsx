import { tamaguiConfig } from "@aqui-suena/config";
import type { ThemePreference } from "@aqui-suena/ui/state/theme";
import { ThemePreferenceProvider } from "@aqui-suena/ui/state/theme-preference";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useState } from "react";
import { TamaguiProvider, Theme } from "tamagui";

type UiProviderProps = {
  children: ReactNode;
  queryClient?: QueryClient;
  theme?: ThemePreference;
  onThemeChange?: (next: ThemePreference) => void;
};

export function UiProvider({
  children,
  queryClient,
  theme = "noche",
  onThemeChange,
}: UiProviderProps) {
  const [fallbackClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
      }),
  );
  const client = queryClient ?? fallbackClient;

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
      <ThemePreferenceProvider scheme={theme} onChange={onThemeChange}>
        <Theme name={theme}>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </Theme>
      </ThemePreferenceProvider>
    </TamaguiProvider>
  );
}
