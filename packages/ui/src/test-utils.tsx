import type { SupportedLocale } from "@aqui-suena/ui/i18n";
import { LocaleProvider } from "@aqui-suena/ui/i18n";
import { getDictionary } from "@aqui-suena/ui/i18n/locales";
import { UiProvider } from "@aqui-suena/ui/shared";
import type { ThemePreference } from "@aqui-suena/ui/state";
import { type RenderOptions, type RenderResult, render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";

// Shared render helper for UI tests: wraps the subtree in the same provider
// stack (UiProvider + LocaleProvider) every component test needs. Centralizing
// this keeps the provider setup in one place so a change to the app shell
// (e.g. a new context) updates every test at once instead of N files.
export function renderWithProviders(
  ui: ReactElement,
  options?: RenderOptions & {
    locale?: SupportedLocale;
    theme?: ThemePreference;
    onThemeChange?: (next: ThemePreference) => void;
  },
): RenderResult {
  const { locale = "en", theme, onThemeChange, ...renderOptions } = options ?? {};
  const wrapper = ({ children }: { children: ReactNode }) => (
    <UiProvider theme={theme} onThemeChange={onThemeChange}>
      <LocaleProvider locale={locale} dictionary={getDictionary(locale)} onChange={() => {}}>
        {children}
      </LocaleProvider>
    </UiProvider>
  );
  return render(ui, { ...renderOptions, wrapper });
}
