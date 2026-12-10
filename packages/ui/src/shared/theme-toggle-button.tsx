import { useLocale } from "@aqui-suena/ui/i18n/locale-context";
import { Icon } from "@aqui-suena/ui/shared/icon";
import { useThemePreference } from "@aqui-suena/ui/state/theme-preference";
import { Button } from "tamagui";

export function ThemeToggleButton({ testID = "landing-theme" }: { testID?: string }) {
  const { dictionary } = useLocale();
  const { scheme, toggleTheme } = useThemePreference();

  return (
    <Button
      testID={testID}
      type="button"
      aria-label={dictionary.changeTheme}
      onPress={toggleTheme}
      width={44}
      height={44}
      rounded={22}
      p={0}
      bg="surface2"
      items="center"
      justify="center"
    >
      <Icon name={scheme === "noche" ? "sun" : "moon"} size={22} tone="text" />
    </Button>
  );
}
