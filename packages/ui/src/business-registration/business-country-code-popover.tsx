import { BusinessCountryCodeList } from "@aqui-suena/ui/business-registration/business-country-list";
import {
  businessCountryDialCode,
  businessCountryFlag,
  businessCountryName,
  resolveBusinessCountry,
} from "@aqui-suena/ui/business-registration/country-codes";
import { useHardwareBackHandler } from "@aqui-suena/ui/business-registration/use-hardware-back-handler";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { useCallback, useEffect, useState } from "react";
import { Button, Popover, Text } from "tamagui";

export function BusinessCountryCodePopover({
  testID,
  selectedIso,
  onSelect,
}: {
  readonly testID: string;
  readonly selectedIso: string;
  readonly onSelect: (iso: string) => void;
}) {
  const { dictionary, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const country = resolveBusinessCountry(selectedIso);
  const dialCode = businessCountryDialCode(country.iso);

  useHardwareBackHandler(open, close);

  useEffect(() => {
    if (!open || typeof document === "undefined") {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        close();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, close]);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      placement="bottom-start"
      allowFlip
      stayInFrame
      offset={8}
      zIndex={1000}
    >
      <Popover.Trigger asChild>
        <Button
          testID={`${testID}-country`}
          type="button"
          aria-label={`${dictionary.businessCountryCodeLabel}: ${businessCountryName(country, locale)} ${dialCode}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          height={48}
          minH={48}
          px={10}
          gap={4}
          bg="surface2"
          borderWidth={1}
          borderColor="borderColor"
          rounded={14}
          items="center"
          justify="center"
        >
          <Text aria-hidden={true} fontSize={18} shrink={0}>
            {businessCountryFlag(country.iso)}
          </Text>
          <Text color="text" fontSize={14} fontWeight="700">
            {dialCode}
          </Text>
          <Icon name="chevron-down" size={16} tone="muted" />
        </Button>
      </Popover.Trigger>
      <Popover.Content
        testID="business-country-popover"
        role="dialog"
        aria-label={dictionary.businessCountryCodeTitle}
        width={320}
        p={14}
        gap={10}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={20}
        overflow="hidden"
      >
        <BusinessCountryCodeList
          selectedIso={country.iso}
          locale={locale}
          dictionary={dictionary}
          onSelect={(iso) => {
            onSelect(iso);
            setOpen(false);
          }}
          onClose={close}
        />
      </Popover.Content>
    </Popover>
  );
}
