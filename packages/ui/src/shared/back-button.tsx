import { Icon } from "@aqui-suena/ui/shared/icon";
import { Button } from "tamagui";

export function BackButton({
  label,
  testID,
  onPress,
}: {
  label: string;
  testID: string;
  onPress?: () => void;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      aria-label={label}
      width={44}
      height={44}
      px={0}
      bg="transparent"
      borderWidth={0}
      onPress={onPress}
    >
      <Icon name="chevron-left" size={22} tone="text" />
    </Button>
  );
}
