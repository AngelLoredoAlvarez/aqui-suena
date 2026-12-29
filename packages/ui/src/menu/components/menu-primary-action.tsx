import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { Icon, type IconName } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack, YStack } from "tamagui";

export type MenuPrimaryActionProps = {
  readonly testID: string;
  readonly titleTestID?: string;
  readonly title: string;
  readonly description?: string;
  readonly icon: IconName;
  readonly onPress?: () => void;
};

export function MenuPrimaryAction({
  testID,
  titleTestID,
  title,
  description,
  icon,
  onPress,
}: MenuPrimaryActionProps) {
  const scale = useMenuScale();
  const titleSize = Math.round(16 * scale);
  const titleMinSize = Math.round(12 * scale);
  const hintSize = Math.round(13 * scale);
  const hintMinSize = Math.max(8, Math.round(9 * scale));

  return (
    <Button
      testID={testID}
      type="button"
      aria-label={title}
      onPress={onPress}
      minH={60}
      px={14}
      gap={12}
      items="center"
      justify="flex-start"
      bg="accent"
      rounded={18}
    >
      <YStack
        width={40}
        height={40}
        shrink={0}
        bg="onAccent"
        rounded={999}
        items="center"
        justify="center"
      >
        <Icon name={icon} size={20} tone="accent" />
      </YStack>
      <YStack flex={1} minW={0} items="flex-start" gap={1}>
        <XStack width="100%" minW={0}>
          <FittedText
            testID={titleTestID}
            text={title}
            maxFontSize={titleSize}
            minFontSize={titleMinSize}
            color="onAccent"
            fontWeight="700"
          />
        </XStack>
        {description === undefined ? null : (
          <XStack width="100%" minW={0} opacity={0.85}>
            <FittedText
              text={description}
              maxFontSize={hintSize}
              minFontSize={hintMinSize}
              color="onAccent"
            />
          </XStack>
        )}
      </YStack>
      <Icon name="chevron-right" size={18} tone="onAccent" />
    </Button>
  );
}
