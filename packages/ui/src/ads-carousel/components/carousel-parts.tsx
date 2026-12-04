import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { callUrl, mapsUrl, whatsappUrl } from "@aqui-suena/ui/shared/utils/contact-links";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { Button, Text, XStack, YStack } from "tamagui";

export function ContactRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress?: () => void;
}) {
  return (
    <Button
      type="button"
      width="100%"
      minH={52}
      p={0}
      bg="transparent"
      borderWidth={0}
      borderBottomWidth={1}
      borderColor="borderColor"
      flexDirection="row"
      items="center"
      justify="flex-start"
      gap={12}
      onPress={onPress}
    >
      <YStack flex={1} minW={0} items="flex-start" gap={2}>
        <Text color="muted" fontSize={12}>
          {label}
        </Text>
        <Text color="text" fontWeight="700" fontSize={14} numberOfLines={2}>
          {value}
        </Text>
      </YStack>
      <Icon name="chevron-right" size={18} tone="text" />
    </Button>
  );
}

export function ContactActions({
  phone = null,
  address = null,
}: {
  phone?: string | null;
  address?: string | null;
}) {
  const { dictionary } = useLocale();
  const call = callUrl(phone);
  const wa = whatsappUrl(phone);
  const maps = mapsUrl(address);

  return (
    <XStack gap={8} mt="auto" pt={8}>
      <Button
        flex={1}
        minH={48}
        rounded={999}
        bg="accent"
        p={0}
        px={6}
        items="center"
        justify="center"
        disabled={call === null}
        opacity={call === null ? 0.4 : 1}
        onPress={() => {
          if (call !== null) openExternal(call);
        }}
      >
        <Text color="onAccent" fontWeight="700" fontSize={12} numberOfLines={1}>
          {dictionary.call}
        </Text>
      </Button>
      <Button
        flex={1}
        minH={48}
        rounded={999}
        bg="surface2"
        p={0}
        px={6}
        items="center"
        justify="center"
        disabled={wa === null}
        opacity={wa === null ? 0.4 : 1}
        onPress={() => {
          if (wa !== null) openExternal(wa);
        }}
      >
        <Text color="text" fontWeight="700" fontSize={12} numberOfLines={1}>
          {dictionary.whatsapp}
        </Text>
      </Button>
      <Button
        flex={1}
        minH={48}
        rounded={999}
        bg="surface2"
        p={0}
        px={6}
        items="center"
        justify="center"
        disabled={maps === null}
        opacity={maps === null ? 0.4 : 1}
        onPress={() => {
          if (maps !== null) openExternal(maps);
        }}
      >
        <Text color="text" fontWeight="700" fontSize={12} numberOfLines={1}>
          {dictionary.directions}
        </Text>
      </Button>
    </XStack>
  );
}

export function FlyerNavButton({
  direction,
  label,
  onPress,
}: {
  direction: "previous" | "next";
  label: string;
  onPress: () => void;
}) {
  const isPrevious = direction === "previous";

  return (
    <Button
      testID={`ads-carousel-${direction}`}
      type="button"
      aria-label={label}
      onPress={onPress}
      position="absolute"
      t="50%"
      mt={-22}
      {...(isPrevious ? { l: 12 } : { r: 12 })}
      width={44}
      height={44}
      p={0}
      rounded={22}
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      items="center"
      justify="center"
      z={2}
    >
      <Icon name={isPrevious ? "chevron-left" : "chevron-right"} size={22} tone="text" />
    </Button>
  );
}
