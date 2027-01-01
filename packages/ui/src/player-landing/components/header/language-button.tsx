import { useLocale } from "@aqui-suena/ui/i18n";
import { LanguageTrigger } from "@aqui-suena/ui/player-landing/components/header/language-trigger";
import { Icon } from "@aqui-suena/ui/shared";
import { useEffect, useRef, useState } from "react";
import { Button, Text, YStack } from "tamagui";

const LANGUAGES = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
] as const;

export function LanguageButton({ compact = false }: { compact?: boolean }) {
  const { locale, onChange, dictionary } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const closeOutside = (event: PointerEvent): void => {
      const root = rootRef.current;

      if (root !== null && event.target instanceof Node && !root.contains(event.target)) {
        setOpen(false);
      }
    };

    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} style={{ position: "relative" }}>
      <LanguageTrigger
        compact={compact}
        locale={locale}
        dictionary={dictionary}
        open={open}
        onPress={() => setOpen((current) => !current)}
      />
      {open ? (
        <YStack
          testID="landing-language-menu"
          role="menu"
          aria-label={dictionary.changeLanguage}
          position="absolute"
          t="100%"
          r={0}
          mt={8}
          z={1000}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={12}
          p={4}
        >
          <YStack gap={2} items="stretch">
            {LANGUAGES.map((language) => (
              <Button
                key={language.value}
                testID={`landing-language-${language.value}`}
                type="button"
                role="menuitem"
                aria-checked={locale === language.value}
                onPress={() => {
                  onChange(language.value);
                  setOpen(false);
                }}
                height={36}
                px={8}
                rounded={8}
                bg={locale === language.value ? "surface2" : "transparent"}
                justify="space-between"
                gap={8}
              >
                <Text color="text" fontWeight="600" fontSize={14}>
                  {language.label}
                </Text>
                {locale === language.value ? <Icon name="check" size={16} tone="accent" /> : null}
              </Button>
            ))}
          </YStack>
        </YStack>
      ) : null}
    </div>
  );
}
