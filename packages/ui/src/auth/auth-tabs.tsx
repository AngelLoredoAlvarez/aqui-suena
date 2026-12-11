import type { AuthTab } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack } from "tamagui";

const tabs: readonly AuthTab[] = ["signIn", "createAccount"];

export function AuthTabs({
  active,
  onChange,
}: {
  active: AuthTab;
  onChange?: (tab: AuthTab) => void;
}) {
  const { dictionary } = useLocale();

  return (
    <XStack role="tablist" width="100%" gap={0}>
      {tabs.map((tab) => {
        const selected = tab === active;
        const label = tab === "signIn" ? dictionary.signIn : dictionary.createAccount;

        return (
          <Button
            key={tab}
            testID={`auth-tab-${tab}`}
            type="button"
            role="tab"
            aria-label={label}
            aria-selected={selected}
            onPress={() => {
              if (!selected) {
                onChange?.(tab);
              }
            }}
            flex={1}
            minH={48}
            px={4}
            bg="transparent"
            rounded={0}
            borderWidth={0}
            borderBottomWidth={3}
            borderBottomColor={selected ? "accent" : "borderColor"}
          >
            <FittedText
              text={label}
              maxFontSize={15}
              minFontSize={10}
              color={selected ? "text" : "muted"}
              fontWeight="700"
              textAlign="center"
            />
          </Button>
        );
      })}
    </XStack>
  );
}
