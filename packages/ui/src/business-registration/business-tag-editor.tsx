import {
  BusinessAddButton,
  BusinessTagChip,
} from "@aqui-suena/ui/business-registration/business-chip";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Button, XStack, YStack } from "tamagui";

export function BusinessTagEditor({
  testID,
  items,
  onChange,
  addLabel,
  fieldLabel,
  removeLabel,
}: {
  readonly testID: string;
  readonly items: readonly string[];
  readonly onChange: (items: readonly string[]) => void;
  readonly addLabel: string;
  readonly fieldLabel: string;
  readonly removeLabel: (item: string) => string;
}) {
  const { dictionary } = useLocale();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const add = (): void => {
    const value = draft.trim();

    if (value.length === 0) {
      return;
    }

    if (!items.includes(value)) {
      onChange([...items, value]);
    }

    setDraft("");
    setAdding(false);
  };

  return (
    <YStack width="100%" gap={8}>
      <XStack gap={6} flexWrap="wrap" items="center">
        {items.map((item, index) => (
          <BusinessTagChip
            key={`${item}-${index}`}
            testID={`${testID}-item-${index}`}
            label={item}
            removeLabel={removeLabel(item)}
            onRemove={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          />
        ))}
        {adding ? null : (
          <BusinessAddButton
            testID={`${testID}-add`}
            label={addLabel}
            dashed
            onPress={() => setAdding(true)}
          />
        )}
      </XStack>
      {adding ? (
        <YStack width="100%" gap={8}>
          <BusinessField
            testID={`${testID}-input`}
            label={fieldLabel}
            value={draft}
            onChangeText={setDraft}
          />
          <XStack gap={8} items="center">
            <Button
              testID={`${testID}-confirm`}
              type="button"
              role="button"
              aria-label={dictionary.businessCatalogAdd}
              onPress={add}
              minH={40}
              px={16}
              bg="accent"
              rounded={999}
              items="center"
              justify="center"
            >
              <FittedText
                text={dictionary.businessCatalogAdd}
                maxFontSize={13}
                minFontSize={10}
                color="onAccent"
                fontWeight="700"
              />
            </Button>
            <Button
              testID={`${testID}-cancel`}
              type="button"
              role="button"
              aria-label={dictionary.businessCatalogCancel}
              onPress={() => {
                setDraft("");
                setAdding(false);
              }}
              minH={40}
              px={16}
              bg="transparent"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              items="center"
              justify="center"
            >
              <FittedText
                text={dictionary.businessCatalogCancel}
                maxFontSize={13}
                minFontSize={10}
                color="text"
                fontWeight="600"
              />
            </Button>
          </XStack>
        </YStack>
      ) : null}
    </YStack>
  );
}
