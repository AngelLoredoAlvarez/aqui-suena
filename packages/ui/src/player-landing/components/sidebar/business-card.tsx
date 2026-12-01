import { useLocale } from "@aqui-suena/ui/i18n";
import { categoryTone } from "@aqui-suena/ui/player-landing/utils/category-tone";
import { fitNameFontSize } from "@aqui-suena/ui/shared/utils/fit-name-font-size";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Button, isWeb, type TamaguiTextElement, Text, XStack, YStack } from "tamagui";

const BASE_NAME_FONT_SIZE = 14;
const MIN_NAME_FONT_SIZE = 8;

export type BusinessCardItem = {
  id: string;
  name: string;
  category: string;
  subcategory?: string | null;
  isOpen: boolean;
  delivery: boolean;
  plan: string;
};

type CardBadgeTone = "ok" | "error" | ReturnType<typeof categoryTone>;

function CardBadge({
  testID,
  tone,
  children,
}: {
  testID: string;
  tone: CardBadgeTone;
  children: ReactNode;
}) {
  return (
    <Text
      testID={testID}
      color={tone}
      fontSize={11}
      fontWeight="700"
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={999}
      px={8}
      py={4}
      shrink={0}
    >
      {children}
    </Text>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function splitMatch(name: string, query: string | undefined): { text: string; match: boolean }[] {
  const term = query?.trim() ?? "";

  if (term.length === 0) return [{ text: name, match: false }];

  const index = name.toLocaleLowerCase("es-MX").indexOf(term.toLocaleLowerCase("es-MX"));

  if (index < 0) return [{ text: name, match: false }];

  return [
    { text: name.slice(0, index), match: false },
    { text: name.slice(index, index + term.length), match: true },
    { text: name.slice(index + term.length), match: false },
  ].filter((part) => part.text.length > 0);
}

export function BusinessCard({
  item,
  selected,
  onPress,
  product = null,
  showPlanBadge = false,
  query,
}: {
  item: BusinessCardItem;
  selected: boolean;
  onPress?: () => void;
  product?: { name: string; price: number } | null;
  showPlanBadge?: boolean;
  query?: string;
}) {
  const { dictionary } = useLocale();
  const [nameWidth, setNameWidth] = useState<number>();
  const nameRef = useRef<TamaguiTextElement>(null);
  const nameFontSize = fitNameFontSize(
    item.name,
    nameWidth,
    BASE_NAME_FONT_SIZE,
    MIN_NAME_FONT_SIZE,
  );
  const parts = splitMatch(item.name, query);
  const showPlan = showPlanBadge && item.plan !== "community";
  const price = product === null ? null : `$${(product.price / 100).toFixed(2)}`;

  useEffect(() => {
    if (!isWeb) return;

    const node = nameRef.current;
    if (!node || !("getBoundingClientRect" in node)) return;

    const element = node as HTMLElement;
    const updateWidth = (): void => {
      const width = element.getBoundingClientRect().width;
      if (width > 0) setNameWidth(width);
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Button
      testID={`business-card-${item.id}`}
      type="button"
      onPress={onPress}
      width="100%"
      p={10}
      gap={10}
      items="center"
      justify="flex-start"
      bg="surface"
      borderWidth={selected ? 2 : 1}
      borderColor={selected ? "accent" : "borderColor"}
      rounded={20}
    >
      <YStack width={48} height={48} rounded={14} bg="surface2" items="center" justify="center">
        <Text color="text" fontWeight="700" fontSize={16}>
          {initials(item.name)}
        </Text>
      </YStack>
      <YStack flex={1} minW={0} gap={3}>
        <XStack minW={0} items="center" gap={8}>
          <Text
            ref={nameRef}
            color="text"
            fontWeight="700"
            fontSize={nameFontSize}
            numberOfLines={1}
            style={{ textAlign: "left" }}
            flex={1}
            onLayout={
              isWeb
                ? undefined
                : (event: LayoutChangeEvent) => setNameWidth(event.nativeEvent.layout.width)
            }
          >
            {parts.map((part, index) =>
              part.match ? (
                <Text key={index} color="accent">
                  {part.text}
                </Text>
              ) : (
                part.text
              ),
            )}
          </Text>
          <CardBadge
            testID={`business-card-${item.id}-category`}
            tone={categoryTone(item.category)}
          >
            {dictionary.category(item.subcategory ?? item.category)}
          </CardBadge>
          <CardBadge testID={`business-card-${item.id}-status`} tone={item.isOpen ? "ok" : "error"}>
            {item.isOpen ? dictionary.open : dictionary.closed}
          </CardBadge>
        </XStack>
        {showPlan || product !== null ? (
          <XStack minW={0} items="center" gap={6}>
            {showPlan ? (
              <Text
                testID={`business-card-${item.id}-plan`}
                color="onAccent"
                bg="accent"
                fontSize={10}
                fontWeight="800"
                rounded={999}
                px={7}
                py={2}
                shrink={0}
              >
                {dictionary.paidPlanBadge}
              </Text>
            ) : null}
            {product !== null && price !== null ? (
              <Text
                testID={`business-card-${item.id}-product`}
                color="muted"
                fontSize={12}
                fontWeight="600"
                numberOfLines={1}
                flex={1}
                minW={0}
              >
                {dictionary.productMatch(product.name, price)}
              </Text>
            ) : null}
          </XStack>
        ) : null}
      </YStack>
    </Button>
  );
}
