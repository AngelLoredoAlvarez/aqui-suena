import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button } from "tamagui";

export function AuthLinkButton({
  testID,
  label,
  onPress,
  disabled = false,
}: {
  testID?: string;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      self="flex-start"
      minH={40}
      px={0}
      bg="transparent"
      borderWidth={0}
      opacity={disabled ? 0.5 : 1}
    >
      <FittedText
        text={label}
        maxFontSize={15}
        minFontSize={10}
        color="accent"
        fontWeight="700"
        fill={false}
      />
    </Button>
  );
}
