import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { callUrl, mapsUrl, whatsappUrl } from "@aqui-suena/ui/shared/utils/contact-links";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { Button, isWeb, XStack, YStack } from "tamagui";

export function ContactRow({ label, value }: { label: string; value: string }) {
  return (
    <YStack width="100%" minH={52} py={10} gap={2} borderBottomWidth={1} borderColor="borderColor">
      <XStack width="100%" minW={0}>
        <FittedText text={label} maxFontSize={12} minFontSize={9} color="muted" />
      </XStack>
      <XStack width="100%" minW={0}>
        <FittedText text={value} maxFontSize={14} minFontSize={9} color="text" fontWeight="700" />
      </XStack>
    </YStack>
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
  const whatsappPrimary = isWeb;

  return (
    <XStack gap={8} mt="auto" pt={8}>
      {isWeb ? null : (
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
          <FittedText
            text={dictionary.call}
            maxFontSize={12}
            minFontSize={8}
            color="onAccent"
            fontWeight="700"
            textAlign="center"
          />
        </Button>
      )}
      <Button
        flex={1}
        minH={48}
        rounded={999}
        bg={whatsappPrimary ? "accent" : "surface2"}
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
        <FittedText
          text={dictionary.whatsapp}
          maxFontSize={12}
          minFontSize={8}
          color={whatsappPrimary ? "onAccent" : "text"}
          fontWeight="700"
          textAlign="center"
        />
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
        <FittedText
          text={dictionary.directions}
          maxFontSize={12}
          minFontSize={8}
          color="text"
          fontWeight="700"
          textAlign="center"
        />
      </Button>
    </XStack>
  );
}

export function ViewBusinessCta({
  label,
  isWide,
  fontSize,
  availableWidth,
  onPress,
}: {
  label: string;
  isWide: boolean;
  fontSize: number;
  availableWidth?: number;
  onPress?: () => void;
}) {
  return (
    <Button
      testID="ads-carousel-view-business"
      type="button"
      mt={8}
      rounded={999}
      bg={isWide ? "surface2" : "accent"}
      color={isWide ? undefined : "onAccent"}
      fontWeight={isWide ? undefined : "700"}
      minH={isWide ? 48 : 52}
      px={isWide ? 18 : 22}
      gap={8}
      items="center"
      self="flex-start"
      shrink={isWide ? 0 : undefined}
      onPress={onPress}
    >
      <FittedText
        text={label}
        maxFontSize={fontSize}
        minFontSize={11}
        color={isWide ? "text" : "onAccent"}
        fontWeight="700"
        fill={false}
        availableWidth={availableWidth}
      />
      <Icon name="arrow-right" size={18} tone={isWide ? "text" : "onAccent"} />
    </Button>
  );
}

export function FlyerNavButton({
  direction,
  label,
  onPress,
  testID,
}: {
  direction: "previous" | "next";
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  const isPrevious = direction === "previous";

  return (
    <Button
      testID={testID ?? `ads-carousel-${direction}`}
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
