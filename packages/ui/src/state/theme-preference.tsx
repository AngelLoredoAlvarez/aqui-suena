import type { ThemePreference } from "@aqui-suena/ui/state/theme";
import { createContext, type ReactNode, useCallback, useContext, useMemo } from "react";

type ThemePreferenceContextValue = {
  readonly scheme: ThemePreference;
  readonly toggleTheme: () => void;
};

const ThemePreferenceContext = createContext<ThemePreferenceContextValue | null>(null);

export function ThemePreferenceProvider({
  scheme,
  onChange,
  children,
}: {
  scheme: ThemePreference;
  onChange?: (next: ThemePreference) => void;
  children: ReactNode;
}) {
  const toggleTheme = useCallback(() => {
    onChange?.(scheme === "noche" ? "brasa" : "noche");
  }, [onChange, scheme]);

  const value = useMemo(() => ({ scheme, toggleTheme }), [scheme, toggleTheme]);

  return (
    <ThemePreferenceContext.Provider value={value}>{children}</ThemePreferenceContext.Provider>
  );
}

export function useThemePreference(): ThemePreferenceContextValue {
  const value = useContext(ThemePreferenceContext);

  if (value === null) {
    throw new Error("useThemePreference must be used inside UiProvider");
  }

  return value;
}
