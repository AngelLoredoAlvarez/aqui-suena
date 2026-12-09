import { BusinessCards } from "@aqui-suena/ui/support-chat/components/support-business-cards";
import {
  parseSupportMessageBlocks,
  type SupportMessageBusinessItem,
} from "@aqui-suena/ui/support-chat/components/support-message-blocks";
import type { ChatLink } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { Text, XStack, YStack } from "tamagui";

const BODY_FONT_SIZE = 14;
const BODY_LINE_HEIGHT = 1.4;
const BULLET_WIDTH = 12;
const MARKER_MIN_WIDTH = 20;

export type SupportMessageTextProps = {
  readonly text: string;
  readonly links?: readonly ChatLink[];
  readonly onOpenLink?: (link: ChatLink) => void;
};

function BulletList({ items, gap }: { readonly items: readonly string[]; readonly gap: number }) {
  return (
    <YStack gap={gap}>
      {items.map((item, itemIndex) => (
        <XStack key={`item-${itemIndex}`} gap={8} items="flex-start">
          <Text
            color="text"
            fontSize={BODY_FONT_SIZE}
            lineHeight={BODY_LINE_HEIGHT}
            minW={BULLET_WIDTH}
          >
            •
          </Text>
          <Text
            color="text"
            fontSize={BODY_FONT_SIZE}
            lineHeight={BODY_LINE_HEIGHT}
            flex={1}
            minW={0}
          >
            {item}
          </Text>
        </XStack>
      ))}
    </YStack>
  );
}

export function SupportMessageText({ text, links, onOpenLink }: SupportMessageTextProps) {
  const blocks = parseSupportMessageBlocks(text);
  const preferredBusinessCards = new Map<string, SupportMessageBusinessItem>();

  const score = (item: SupportMessageBusinessItem): number =>
    (item.badge === undefined ? 0 : 2) + (item.featured === true ? 1 : 0);

  for (const block of blocks) {
    if (block.kind !== "business-list") continue;

    for (const item of block.items) {
      const key = item.name.toLocaleLowerCase();
      const current = preferredBusinessCards.get(key);

      if (current === undefined || score(item) > score(current)) {
        preferredBusinessCards.set(key, item);
      }
    }
  }

  return (
    <YStack width="100%" gap={8}>
      {blocks.map((block, blockIndex) => {
        if (block.kind === "paragraph") {
          return (
            <Text
              key={`paragraph-${blockIndex}`}
              color="text"
              fontSize={BODY_FONT_SIZE}
              lineHeight={BODY_LINE_HEIGHT}
              style={{ textAlign: "left" }}
            >
              {block.text}
            </Text>
          );
        }

        if (block.kind === "unordered-list") {
          return <BulletList key={`unordered-${blockIndex}`} items={block.items} gap={4} />;
        }

        if (block.kind === "business-list") {
          const items = block.items.filter(
            (item) => preferredBusinessCards.get(item.name.toLocaleLowerCase()) === item,
          );

          if (items.length === 0) {
            return null;
          }

          return (
            <BusinessCards
              key={`business-${blockIndex}`}
              items={items}
              links={links}
              onOpenLink={onOpenLink}
            />
          );
        }

        return (
          <YStack key={`ordered-${blockIndex}`} gap={4}>
            {block.items.map((item, itemIndex) => (
              <XStack key={`item-${itemIndex}`} gap={8} items="flex-start">
                <Text
                  color="text"
                  fontSize={BODY_FONT_SIZE}
                  lineHeight={BODY_LINE_HEIGHT}
                  minW={MARKER_MIN_WIDTH}
                >
                  {item.marker}
                </Text>
                <Text
                  color="text"
                  fontSize={BODY_FONT_SIZE}
                  lineHeight={BODY_LINE_HEIGHT}
                  flex={1}
                  minW={0}
                >
                  {item.text}
                </Text>
              </XStack>
            ))}
          </YStack>
        );
      })}
    </YStack>
  );
}
