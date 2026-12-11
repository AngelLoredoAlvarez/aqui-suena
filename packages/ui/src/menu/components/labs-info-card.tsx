import { useLocale } from "@aqui-suena/ui/i18n";
import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { LabsMark } from "@aqui-suena/ui/shared/labs-mark";
import {
  brasaLabsMarkPalette,
  nocheLabsMarkPalette,
} from "@aqui-suena/ui/shared/labs-mark-palette";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { useThemePreference } from "@aqui-suena/ui/state";
import { Button, Text, XStack, YStack } from "tamagui";

export type LabsInfoCardProps = {
  readonly variant?: "screen" | "dialog";
};

const LABS_CONTACT = {
  email: {
    label: "hola@17labs.mx",
    url: "mailto:hola@17labs.mx",
    icon: "mail" as const,
    testID: "labs-contact-email",
  },
  whatsapp: {
    label: "+52 487 123 4567",
    url: "https://wa.me/524871234567",
    icon: "message-circle" as const,
    testID: "labs-contact-whatsapp",
  },
  phone: {
    label: "+52 487 765 4321",
    url: "tel:+524877654321",
    icon: "phone" as const,
    testID: "labs-contact-phone",
  },
} as const;

function ContactRow({
  icon,
  label,
  url,
  testID,
  scale,
}: {
  icon: "mail" | "message-circle" | "phone";
  label: string;
  url: string;
  testID: string;
  scale: number;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      aria-label={label}
      minH={28}
      p={0}
      gap={10}
      items="center"
      justify="flex-start"
      bg="transparent"
      borderWidth={0}
      onPress={() => openExternal(url)}
    >
      <Icon name={icon} size={18} tone="accent" />
      <XStack flex={1} minW={0}>
        <FittedText
          text={label}
          maxFontSize={Math.round(13 * scale)}
          minFontSize={Math.max(8, Math.round(10 * scale))}
          color="accent"
          fontWeight="600"
        />
      </XStack>
    </Button>
  );
}

export function LabsInfoCard({ variant = "screen" }: LabsInfoCardProps) {
  const { dictionary } = useLocale();
  const { scheme } = useThemePreference();
  const scale = useMenuScale();
  const palette = scheme === "brasa" ? brasaLabsMarkPalette : nocheLabsMarkPalette;
  const dialog = variant === "dialog";
  const markSize = dialog ? 64 : Math.round(56 * scale);
  const wordmarkSize = dialog ? 26 : Math.round(22 * scale);
  const bodySize = Math.round(13 * scale);

  return (
    <YStack
      testID="labs-card"
      width="100%"
      maxW={dialog ? undefined : 366}
      gap={8}
      py={12}
      px={14}
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      rounded={20}
    >
      <XStack gap={14} items="center">
        <LabsMark
          markSize={markSize}
          wordmarkSize={wordmarkSize}
          label="17 Labs"
          palette={palette}
        />
        <YStack flex={1} minW={0} gap={4}>
          <XStack width="100%" minW={0}>
            <FittedText
              testID="labs-tagline"
              text={dictionary.labsTagline}
              maxFontSize={Math.max(10, Math.round(14 * scale))}
              minFontSize={Math.max(8, Math.round(10 * scale))}
              color="accent"
              fontWeight="700"
            />
          </XStack>
          <Text color="muted" fontSize={bodySize} lineHeight={1.4}>
            {dictionary.labsDescription}
          </Text>
        </YStack>
      </XStack>
      <YStack gap={2}>
        <ContactRow {...LABS_CONTACT.email} scale={scale} />
        <ContactRow {...LABS_CONTACT.whatsapp} scale={scale} />
        <ContactRow {...LABS_CONTACT.phone} scale={scale} />
      </YStack>
    </YStack>
  );
}
