import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/categories";
import type { BusinessSearchItem } from "@aqui-suena/api/client";
import { useLocale } from "@aqui-suena/ui/i18n";
import { BusinessCard } from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import {
  type Filter,
  FilterChip,
} from "@aqui-suena/ui/player-landing/components/sidebar/filter-chip";
import { SearchField } from "@aqui-suena/ui/player-landing/components/sidebar/search-field";
import { usePlayerInsets } from "@aqui-suena/ui/player-landing/player-insets";
import { RecentSearchList } from "@aqui-suena/ui/search/components/recent-search-list";
import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { useRecentSearches } from "@aqui-suena/ui/search/hooks/use-recent-searches";
import { type RecentSearchStore, recentSearchKind } from "@aqui-suena/ui/search/recent-searches";
import { resolveSearchQuery } from "@aqui-suena/ui/search/resolve-search-query";
import { buildSearchStatus } from "@aqui-suena/ui/search/search-status";
import { Icon } from "@aqui-suena/ui/shared";
import { deviceFontScale } from "@aqui-suena/ui/shared/utils/device-font-scale";
import { fitNameFontSize } from "@aqui-suena/ui/shared/utils/fit-name-font-size";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, isWeb, ScrollView, type TamaguiTextElement, Text, XStack, YStack } from "tamagui";

const CATEGORY_LABEL_FONT_SIZE = 13;
const CATEGORY_LABEL_MIN_FONT_SIZE = 8;

function CategoryChipLabel({ label }: { readonly label: string }) {
  const [width, setWidth] = useState<number>();
  const labelRef = useRef<TamaguiTextElement>(null);

  // Fit in base units: RN multiplies the rendered size by the system font
  // scale, so the label stays complete with accessibility scaling on.
  const available = width === undefined ? undefined : width / deviceFontScale;

  const fontSize = fitNameFontSize(
    label,
    available,
    CATEGORY_LABEL_FONT_SIZE,
    CATEGORY_LABEL_MIN_FONT_SIZE,
  );

  useEffect(() => {
    if (!isWeb) return;

    const node = labelRef.current;
    if (!node || !("getBoundingClientRect" in node)) return;

    const element = node as unknown as HTMLElement;

    const updateWidth = (): void => {
      const measured = element.getBoundingClientRect().width;
      if (measured > 0) setWidth(measured);
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <Text
      ref={labelRef}
      color="text"
      fontWeight="700"
      fontSize={fontSize}
      numberOfLines={1}
      flex={1}
      minW={0}
      onLayout={isWeb ? undefined : (event) => setWidth(event.nativeEvent.layout.width)}
    >
      {label}
    </Text>
  );
}

export function MobileSearchScreen({
  recentSearchStore,
  onBack,
  onSelectBusiness,
}: {
  recentSearchStore?: RecentSearchStore;
  onBack?: () => void;
  onSelectBusiness?: (item: BusinessSearchItem) => void;
}) {
  const { dictionary } = useLocale();
  const insets = usePlayerInsets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const { recent, remember } = useRecentSearches(recentSearchStore);
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, 300);
  const resolved = resolveSearchQuery(debounced, filter, dictionary);

  const search = useBusinessSearch({
    q: resolved.q,
    category: resolved.category,
    subcategory: resolved.subcategory,
    openNow: filter === "open" ? true : undefined,
    delivery: filter === "delivery" ? true : undefined,
    limit: 20,
  });

  const results = search.data ?? [];
  const active = trimmed.length > 0 || resolved.category !== null;
  const browsing = trimmed.length === 0 && resolved.category !== null;
  const waiting = active && debounced !== trimmed;

  let categoryLabel: string | null = null;

  if (resolved.subcategory !== null) {
    categoryLabel = dictionary.category(resolved.subcategory);
  } else if (resolved.category !== null) {
    categoryLabel = dictionary.category(resolved.category);
  }

  const status = active
    ? buildSearchStatus({
        dictionary,
        results,
        categoryLabel,
        waiting,
        isPending: search.isPending,
        isError: search.isError,
      })
    : null;

  const empty = active && !waiting && !search.isPending && !search.isError && results.length === 0;
  const selectedId = selectedBusinessId;

  useEffect(() => {
    if (search.isSuccess === true && debounced.length > 0) {
      remember(debounced, recentSearchKind(debounced, dictionary));
    }
  }, [debounced, dictionary, remember, search.isSuccess]);

  const filters = useMemo(
    () => [
      { key: "all" as const, label: dictionary.allFilter },
      ...BUSINESS_CATEGORY_ORDER.map((category) => ({
        key: `category:${category}` as Filter,
        label: dictionary.category(category),
      })),
      { key: "open" as const, label: dictionary.openNowFilter },
      { key: "delivery" as const, label: dictionary.deliveryFilter },
    ],
    [dictionary],
  );

  const selectFilter = (next: Filter): void => {
    if (trimmed.length > 0 && resolveSearchQuery(trimmed, "all", dictionary).q.length === 0) {
      setQuery("");
    }
    setFilter(next);
  };

  const clearSearch = (): void => {
    setQuery("");
    setFilter("all");
  };

  return (
    <YStack
      testID="mobile-search"
      flex={1}
      bg="bg"
      px={12}
      pt={insets.top + 8}
      pb={insets.bottom + 16}
      gap={12}
    >
      <XStack height={52} gap={8} items="center">
        <Button
          testID="mobile-search-back"
          type="button"
          aria-label={dictionary.back}
          width={44}
          height={44}
          px={0}
          bg="transparent"
          borderWidth={0}
          onPress={onBack}
        >
          <Icon name="chevron-left" size={22} tone="text" />
        </Button>
        <YStack flex={1} minW={0}>
          <SearchField value={query} onChange={setQuery} onClear={() => setQuery("")} />
        </YStack>
      </XStack>

      {active ? (
        <YStack flex={1} minH={0} gap={10}>
          <ScrollView
            testID="mobile-search-filters"
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
          >
            <XStack gap={8} pr={2} shrink={0}>
              {filters.map((entry) => (
                <FilterChip
                  key={entry.key}
                  filter={entry.key}
                  label={entry.label}
                  selected={filter === entry.key}
                  onSelect={selectFilter}
                />
              ))}
            </XStack>
          </ScrollView>
          <Text
            testID="mobile-search-status"
            role="status"
            color="muted"
            fontSize={13}
            fontWeight="600"
          >
            {status}
          </Text>
          {empty ? (
            <YStack
              testID="mobile-search-empty"
              flex={1}
              items="center"
              justify="center"
              gap={10}
              p={24}
              bg="surface"
              borderWidth={1}
              borderColor="borderColor"
              rounded={28}
            >
              <Icon name="search" size={40} tone="muted" />
              <Text color="text" fontWeight="700" fontSize={20} style={{ textAlign: "center" }}>
                {browsing ? dictionary.searchNoResults : dictionary.searchNoResultsFor(trimmed)}
              </Text>
              <Text color="muted" fontSize={13} lineHeight={1.5} style={{ textAlign: "center" }}>
                {dictionary.searchNoResultsHint}
              </Text>
              <Button
                testID="mobile-search-empty-clear"
                type="button"
                bg="surface2"
                borderWidth={1}
                borderColor="borderColor"
                rounded={999}
                minH={40}
                px={16}
                onPress={clearSearch}
              >
                <Text color="text" fontWeight="700" fontSize={13}>
                  {dictionary.clearSearch}
                </Text>
              </Button>
            </YStack>
          ) : (
            <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
              <YStack gap={10} pb={16}>
                {results.map((item) => (
                  <BusinessCard
                    key={item.id}
                    item={item}
                    selected={item.id === selectedId}
                    product={item.product}
                    query={trimmed}
                    onPress={() => {
                      setSelectedBusinessId(item.id);
                      onSelectBusiness?.(item);
                    }}
                  />
                ))}
              </YStack>
            </ScrollView>
          )}
        </YStack>
      ) : (
        <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
          <YStack gap={10} pb={16}>
            <Text color="text" fontWeight="700" fontSize={16}>
              {dictionary.categories}
            </Text>
            <XStack flexWrap="wrap" gap={10}>
              {BUSINESS_CATEGORY_ORDER.map((category) => (
                <Button
                  key={category}
                  testID={`mobile-search-category-${category}`}
                  type="button"
                  flexBasis="45%"
                  grow={1}
                  minH={64}
                  p={10}
                  gap={10}
                  items="center"
                  justify="flex-start"
                  bg="surface"
                  borderWidth={1}
                  borderColor="borderColor"
                  rounded={14}
                  onPress={() => {
                    setQuery(dictionary.category(category));
                    setFilter(`category:${category}`);
                  }}
                >
                  <YStack
                    width={40}
                    height={40}
                    shrink={0}
                    rounded={12}
                    bg="surface2"
                    items="center"
                    justify="center"
                  >
                    <Text color="text" fontWeight="700" fontSize={16}>
                      {dictionary.category(category).slice(0, 1).toUpperCase()}
                    </Text>
                  </YStack>
                  <CategoryChipLabel label={dictionary.category(category)} />
                </Button>
              ))}
            </XStack>
            <RecentSearchList
              testID="mobile-recent-searches"
              recent={recent}
              onSelect={setQuery}
              headingSize={16}
            />
          </YStack>
        </ScrollView>
      )}
    </YStack>
  );
}
