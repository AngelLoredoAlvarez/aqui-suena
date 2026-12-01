import { useLocale } from "@aqui-suena/ui/i18n";
import { type RecentSearch, recentSearchKind } from "@aqui-suena/ui/search/recent-searches";
import { Icon } from "@aqui-suena/ui/shared";
import { Button, Text, YStack } from "tamagui";

export function RecentSearchList({
  recent,
  onSelect,
  testID = "recent-searches",
  headingSize = 18,
}: {
  recent: readonly RecentSearch[];
  onSelect: (term: string) => void;
  testID?: string;
  headingSize?: number;
}) {
  const { dictionary } = useLocale();

  if (recent.length === 0) return null;

  return (
    <YStack testID={testID} gap={0}>
      <Text color="text" fontWeight="700" fontSize={headingSize} mb={2}>
        {dictionary.recentSearches}
      </Text>
      {recent.map((entry) => {
        const kind = entry.kind ?? recentSearchKind(entry.term, dictionary);

        return (
          <Button
            key={entry.term}
            testID={`${testID}-${entry.term}`}
            type="button"
            flexDirection="row"
            items="center"
            gap={10}
            minH={44}
            px={0}
            bg="transparent"
            borderWidth={0}
            borderBottomWidth={1}
            borderColor="borderColor"
            rounded={0}
            onPressIn={() => onSelect(entry.term)}
            onPress={() => onSelect(entry.term)}
          >
            <Icon name="clock" size={20} tone="muted" />
            <Text
              flex={1}
              color="text"
              fontSize={14}
              style={{ textAlign: "left" }}
              numberOfLines={1}
            >
              {entry.term}
            </Text>
            <Text color="muted" fontSize={12} shrink={0}>
              {kind === "category" ? dictionary.recentSearchCategory : dictionary.recentSearchName}
            </Text>
          </Button>
        );
      })}
    </YStack>
  );
}
