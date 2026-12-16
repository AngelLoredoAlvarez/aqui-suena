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

function findBusinessLink(
  links: readonly ChatLink[],
  item: SupportMessageBusinessItem,
): ChatLink | undefined {
  const lowerName = item.name.toLocaleLowerCase();

  const byBusinessName =
    links.find((link) => link.kind === "business" && link.label === item.name) ??
    links.find(
      (link) => link.kind === "business" && link.label.toLocaleLowerCase() === lowerName,
    ) ??
    links.find((link) => link.label.toLocaleLowerCase() === lowerName);

  if (byBusinessName !== undefined) {
    return byBusinessName;
  }

  if (item.featured === true && item.summary !== undefined) {
    const lowerSummary = item.summary.toLocaleLowerCase();

    return links.find(
      (link) => link.channel === "highlighted" && link.label.toLocaleLowerCase() === lowerSummary,
    );
  }

  return undefined;
}

function businessNavigationLink(link: ChatLink, businessName: string): ChatLink {
  if (link.kind !== "product") {
    return link;
  }

  return {
    kind: "business",
    businessId: link.businessId,
    ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
    label: businessName,
    channel: link.channel,
  };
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
      <XStack items="center" gap={10} maxW="100%">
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
        <YStack shrink={1} minW={0} gap={2} items="flex-start">
          <XStack items="center" gap={6} minW={0} maxW="100%">
            <Text
              color="text"
              fontWeight="700"
              fontSize={14}
              numberOfLines={1}
              shrink={1}
              style={{ textAlign: "left" }}
            >
              {item.name}
            </Text>
            {item.badge !== undefined ? (
              <XStack
                shrink={0}
                px={6}
                py={1}
                bg="surface"
                borderWidth={1}
                borderColor="accent"
                rounded={999}
              >
                <Text color="accent" fontSize={10} fontWeight="700">
                  {item.badge}
                </Text>
              </XStack>
            ) : null}
          </XStack>
          <Text color="muted" fontSize={12} style={{ textAlign: "left" }}>
            {item.summary ?? kindLabel}
          </Text>
        </YStack>
        <Icon name="chevron-right" size={18} tone="muted" />
      </XStack>
      {item.details.length > 0 ? (
        <YStack gap={2} pl={54} maxW="100%">
          {item.details.map((detail, detailIndex) => (
            <Text
              key={`detail-${detailIndex}`}
              color="text"
              fontSize={14}
              lineHeight={1.4}
              style={{ textAlign: "left" }}
            >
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
        self="flex-start"
        maxW="100%"
        p={10}
        gap={8}
        bg="surface2"
        borderWidth={1}
        borderColor="borderColor"
        borderLeftWidth={item.featured === true ? 2 : 1}
        borderLeftColor={item.featured === true ? "accent" : "borderColor"}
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
      self="flex-start"
      maxW="100%"
      p={10}
      gap={8}
      flexDirection="column"
      items="stretch"
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      borderLeftWidth={item.featured === true ? 2 : 1}
      borderLeftColor={item.featured === true ? "accent" : "borderColor"}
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
  const highlightedLinks = links.filter((link) => link.channel === "highlighted");
  let featuredIndex = 0;

  return (
    <YStack width="100%" items="flex-start" gap={20}>
      {visible.map((item, index) => {
        const currentFeaturedIndex = item.featured === true ? featuredIndex : -1;

        if (item.featured === true) {
          featuredIndex += 1;
        }

        const matched =
          findBusinessLink(links, item) ??
          (currentFeaturedIndex >= 0 ? highlightedLinks[currentFeaturedIndex] : undefined);

        const link = matched === undefined ? undefined : businessNavigationLink(matched, item.name);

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
