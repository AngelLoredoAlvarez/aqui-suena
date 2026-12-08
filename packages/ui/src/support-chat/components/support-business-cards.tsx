import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import type { SupportMessageBusinessItem } from "@aqui-suena/ui/support-chat/components/support-message-blocks";
import { SupportMoreCard } from "@aqui-suena/ui/support-chat/components/support-more-card";
import type { ChatLink } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { useState } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

const MAX_VISIBLE_BUSINESS_CARDS = 3;

function initials(label: string): string {
  return label
    .split(/[^\p{L}\p{N}]+/u)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function findBusinessLink(links: readonly ChatLink[], name: string): ChatLink | undefined {
  return (
    links.find((link) => link.kind === "business" && link.label === name) ??
    links.find(
      (link) =>
        link.kind === "business" && link.label.toLocaleLowerCase() === name.toLocaleLowerCase(),
    )
  );
}

function BusinessCard({
  item,
  link,
  index,
  kindLabel,
  onOpenLink,
}: {
  item: SupportMessageBusinessItem;
  link: ChatLink | undefined;
  index: number;
  kindLabel: string;
  onOpenLink: (link: ChatLink) => void;
}) {
  const content = (
    <>
      <XStack items="center" gap={10} width="100%">
        <YStack
          width={44}
          height={44}
          shrink={0}
          bg="surface"
          rounded={12}
          items="center"
          justify="center"
        >
          <Text color="text" fontWeight="700" fontSize={14}>
            {initials(item.name)}
          </Text>
        </YStack>
        <YStack flex={1} minW={0} gap={2} items="flex-start">
          <Text color="text" fontWeight="700" fontSize={14} numberOfLines={1}>
            {item.name}
          </Text>
          <Text color="muted" fontSize={12}>
            {kindLabel}
          </Text>
        </YStack>
        <Icon name="chevron-right" size={18} tone="muted" />
      </XStack>
      {item.details.length > 0 ? (
        <YStack gap={2} pl={54} width="100%">
          {item.details.map((detail, detailIndex) => (
            <Text key={`detail-${detailIndex}`} color="text" fontSize={14} lineHeight={1.4}>
              {detail}
            </Text>
          ))}
        </YStack>
      ) : null}
    </>
  );

  const testID = `support-chat-business-card-${link?.businessId ?? index}`;

  if (link === undefined) {
    return (
      <YStack
        testID={testID}
        width="100%"
        p={10}
        gap={8}
        bg="surface2"
        borderWidth={1}
        borderColor="borderColor"
        rounded={16}
      >
        {content}
      </YStack>
    );
  }

  return (
    <Button
      testID={testID}
      type="button"
      width="100%"
      p={10}
      gap={8}
      flexDirection="column"
      items="stretch"
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      rounded={16}
      onPress={() => onOpenLink(link)}
    >
      {content}
    </Button>
  );
}

export type BusinessCardsProps = {
  readonly items: readonly SupportMessageBusinessItem[];
  readonly links?: readonly ChatLink[];
  readonly onOpenLink?: (link: ChatLink) => void;
};

export function BusinessCards({ items, links = [], onOpenLink }: BusinessCardsProps) {
  const { dictionary } = useLocale();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, MAX_VISIBLE_BUSINESS_CARDS);
  const hidden = items.length - MAX_VISIBLE_BUSINESS_CARDS;

  return (
    <YStack width="100%" gap={20}>
      {visible.map((item, index) => {
        const link = findBusinessLink(links, item.name);

        return (
          <BusinessCard
            key={`${item.name}-${index}`}
            item={item}
            link={link}
            index={index}
            kindLabel={dictionary.linkKindBusiness}
            onOpenLink={onOpenLink ?? (() => {})}
          />
        );
      })}
      {!showAll && hidden > 0 ? (
        <SupportMoreCard
          testID="support-chat-more-businesses"
          label={dictionary.viewAllBusinesses}
          hiddenCount={hidden}
          onPress={() => setShowAll(true)}
        />
      ) : null}
    </YStack>
  );
}
