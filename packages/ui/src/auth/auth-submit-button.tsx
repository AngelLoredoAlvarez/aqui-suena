import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button } from "tamagui";

export function AuthSubmitButton({
  testID,
  label,
  loadingLabel,
  loading = false,
  disabled = false,
  onPress,
}: {
  testID?: string;
  label: string;
  loadingLabel: string;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const blocked = disabled || loading;
  const text = loading ? loadingLabel : label;

  return (
    <Button
      testID={testID}
      type="button"
      role="button"
      aria-label={text}
      aria-disabled={blocked || undefined}
      disabled={blocked}
      onPress={onPress}
      width="100%"
      minH={52}
      gap={8}
      bg="accent"
      rounded={999}
      opacity={blocked ? 0.5 : 1}
      items="center"
      justify="center"
    >
      <FittedText
        text={text}
        maxFontSize={15}
        minFontSize={10}
        color="onAccent"
        fontWeight="700"
        textAlign="center"
      />
    </Button>
  );
}
