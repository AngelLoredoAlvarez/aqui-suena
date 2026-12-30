import {
  businessCountryFlag,
  businessCountryName,
  filterBusinessCountries,
} from "@aqui-suena/ui/business-registration/country-codes";
import type { Dictionary, SupportedLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { useRef, useState } from "react";
import {
  Button,
  type GetRef,
  Input,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  XStack,
  YStack,
} from "tamagui";

export type BusinessCountryCodeListProps = {
  readonly selectedIso: string;
  readonly onSelect: (iso: string) => void;
  readonly onClose: () => void;
  readonly locale: SupportedLocale;
  readonly dictionary: Dictionary;
};

export function BusinessCountryCodeList({
  selectedIso,
  onSelect,
  onClose,
  locale,
  dictionary,
}: BusinessCountryCodeListProps) {
  const [query, setQuery] = useState("");
  const countries = filterBusinessCountries(query, locale);
  const scrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const hoverRef = useRef<TamaguiElement>(null);

  const webScrollbar = useHoverScrollbar({
    scrollRef,
    hoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });

  const nativeScrollbar = useNativeScrollbar({ enabled: !isWeb });
  const scrollbar = isWeb ? webScrollbar : nativeScrollbar;

  return (
    <>
      <XStack width="100%" justify="space-between" items="center" gap={8} minH={40}>
        <FittedText
          text={dictionary.businessCountryCodeTitle}
          maxFontSize={18}
          minFontSize={14}
          color="text"
          fontWeight="700"
        />
        <Button
          testID="business-country-close"
          type="button"
          aria-label={dictionary.businessClose}
          width={40}
          height={40}
          minH={40}
          p={0}
          bg="transparent"
          items="center"
          justify="center"
          onPress={onClose}
        >
          <Icon name="x" size={20} tone="text" />
        </Button>
      </XStack>
      <Input
        testID="business-country-search"
        aria-label={dictionary.businessCountrySearchLabel}
        value={query}
        placeholder={dictionary.businessCountrySearchPlaceholder}
        placeholderTextColor="muted"
        onChangeText={setQuery}
        width="100%"
        maxW="100%"
        minW={0}
        minH={44}
        px={12}
        bg="surface2"
        color="text"
        fontSize={14}
        borderWidth={1}
        borderColor="borderColor"
        rounded={12}
      />
      <YStack ref={hoverRef} width="100%" position="relative" style={{ paddingRight: 8 }}>
        <ScrollView
          ref={scrollRef}
          testID="business-country-scroll"
          className="hide-native-scrollbar"
          width="100%"
          maxH={250}
          showsVerticalScrollIndicator={false}
          {...(isWeb ? {} : nativeScrollbar.handlers)}
        >
          {countries.length === 0 ? (
            <Text testID="business-country-no-results" color="muted" fontSize={13} px={4} py={8}>
              {dictionary.businessCountryNoResults}
            </Text>
          ) : (
            <YStack width="100%" gap={6}>
              {countries.map((country) => {
                const selected = country.iso === selectedIso;

                return (
                  <Button
                    key={country.iso}
                    testID={`country-option-${country.iso}`}
                    type="button"
                    aria-pressed={selected}
                    onPress={() => onSelect(country.iso)}
                    width="100%"
                    minH={48}
                    px={12}
                    py={8}
                    gap={8}
                    justify="flex-start"
                    items="center"
                    bg={selected ? "surface2" : "transparent"}
                    borderWidth={1}
                    borderColor={selected ? "accent" : "borderColor"}
                    rounded={14}
                  >
                    <XStack flex={1} minW={0} items="center" gap={8}>
                      <Text aria-hidden={true} fontSize={18} shrink={0}>
                        {businessCountryFlag(country.iso)}
                      </Text>
                      <XStack flex={1} minW={0}>
                        <FittedText
                          text={businessCountryName(country, locale)}
                          maxFontSize={14}
                          minFontSize={10}
                          color="text"
                          fontWeight={selected ? "700" : "400"}
                        />
                      </XStack>
                      <Text color="muted" fontSize={13} shrink={0}>
                        +{country.dialCode}
                      </Text>
                    </XStack>
                    {selected ? <Icon name="check" size={16} tone="accent" /> : null}
                  </Button>
                );
              })}
            </YStack>
          )}
        </ScrollView>
        <ScrollbarThumb
          testID="business-country-scroll-thumb"
          orientation="vertical"
          geometry={scrollbar.geometry}
          visible={scrollbar.visible}
          dragging={scrollbar.dragging}
          thumbRef={scrollbar.thumbRef}
        />
      </YStack>
    </>
  );
}
