import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack } from "tamagui";

export function BusinessChoiceChip({
  testID,
  label,
  selected,
  disabled = false,
  onPress,
}: {
  readonly testID: string;
  readonly label: string;
  readonly selected: boolean;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      role="button"
      aria-label={label}
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onPress={onPress}
      minH={36}
      px={12}
      py={7}
      bg={selected ? "accent" : "surface2"}
      borderWidth={1}
      borderColor={selected ? "accent" : "borderColor"}
      rounded={999}
      opacity={disabled ? 0.5 : 1}
      items="center"
      justify="center"
    >
      <FittedText
        text={label}
        maxFontSize={13}
        minFontSize={10}
        color={selected ? "onAccent" : "text"}
        fontWeight="600"
        textAlign="center"
      />
    </Button>
  );
}

export function BusinessTagChip({
  testID,
  label,
  removeLabel,
  onRemove,
}: {
  readonly testID?: string;
  readonly label: string;
  readonly removeLabel?: string;
  readonly onRemove?: () => void;
}) {
  return (
    <XStack
      testID={testID}
      items="center"
      gap={2}
      minH={36}
      pl={12}
      pr={onRemove === undefined ? 12 : 2}
      py={4}
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={999}
    >
      <FittedText
        text={label}
        maxFontSize={13}
        minFontSize={10}
        color="text"
        fontWeight="600"
        fill={false}
      />
      {onRemove === undefined ? null : (
        <Button
          testID={testID === undefined ? undefined : `${testID}-remove`}
          type="button"
          role="button"
          aria-label={removeLabel ?? label}
          onPress={onRemove}
          width={34}
          height={34}
          minH={34}
          p={0}
          bg="transparent"
          borderWidth={0}
          items="center"
          justify="center"
        >
          <Icon name="x" size={16} tone="muted" />
        </Button>
      )}
    </XStack>
  );
}

export function BusinessAddButton({
  testID,
  label,
  onPress,
  disabled = false,
  dashed = false,
}: {
  readonly testID: string;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly dashed?: boolean;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      role="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onPress={onPress}
      minH={44}
      px={16}
      gap={8}
      bg={dashed ? "transparent" : "surface2"}
      borderWidth={dashed ? 2 : 1}
      borderStyle={dashed ? "dashed" : "solid"}
      borderColor="borderColor"
      rounded={999}
      opacity={disabled ? 0.5 : 1}
      flexDirection="row"
      items="center"
      justify="center"
    >
      <Icon name="plus" size={18} tone="accent" />
      <FittedText
        text={label}
        maxFontSize={14}
        minFontSize={10}
        color="accent"
        fontWeight="700"
        textAlign="center"
      />
    </Button>
  );
}
