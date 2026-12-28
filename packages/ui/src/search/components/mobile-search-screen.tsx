import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/categories";
import type { BusinessSearchItem } from "@aqui-suena/api/client/directory";
import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { BusinessCard } from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import { BusinessCardSkeleton } from "@aqui-suena/ui/player-landing/components/sidebar/business-card-skeleton";
import {
  type Filter,
  FilterChip,
} from "@aqui-suena/ui/player-landing/components/sidebar/filter-chip";
import { SearchField } from "@aqui-suena/ui/player-landing/components/sidebar/search-field";
import { usePlayerInsets } from "@aqui-suena/ui/player-landing/player-insets";
import { RecentSearchList } from "@aqui-suena/ui/search/components/recent-search-list";
import { SEARCH_DEBOUNCE_MS } from "@aqui-suena/ui/search/constants";
import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { useRecentSearches } from "@aqui-suena/ui/search/hooks/use-recent-searches";
import { type RecentSearchStore, recentSearchKind } from "@aqui-suena/ui/search/recent-searches";
import { resolveSearchQuery } from "@aqui-suena/ui/search/resolve-search-query";
import { buildSearchStatus } from "@aqui-suena/ui/search/search-status";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { HorizontalDragScroll } from "@aqui-suena/ui/shared/scrollbar/horizontal-drag-scroll";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { fitSkeletonCount } from "@aqui-suena/ui/shared/skeleton-fit";
import { deviceFontScale } from "@aqui-suena/ui/shared/utils/device-font-scale";
import { fitNameFontSize } from "@aqui-suena/ui/shared/utils/fit-name-font-size";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  type TamaguiTextElement,
  Text,
  useMedia,
  XStack,
  YStack,
} from "tamagui";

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
  onSelectBusiness,
}: {
  recentSearchStore?: RecentSearchStore;
  onSelectBusiness?: (item: BusinessSearchItem) => void;
}) {
  const { dictionary } = useLocale();
  const insets = usePlayerInsets();
  const media = useMedia();
  const viewportHeight = useViewportHeight();
  let headerReserve = 0;

  if (media.xl) {
    headerReserve = 64;
  } else if (media.md) {
    headerReserve = 56;
  }

  const skeletonCards = fitSkeletonCount({
    viewportHeight,
    reservedHeight: 180 + headerReserve + (isWeb ? 0 : insets.top + insets.bottom),
    itemHeight: 70,
    itemGap: 10,
    min: 2,
    max: 8,
    fallback: 4,
  });

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const { recent, remember } = useRecentSearches(recentSearchStore);
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, SEARCH_DEBOUNCE_MS);
  const resolved = resolveSearchQuery(debounced, filter, dictionary);

  const search = useBusinessSearch({
    q: resolved.q,
    category: resolved.category,
    subcategory: resolved.subcategory,
    openNow: filter === "open" ? true : undefined,
    delivery: filter === "delivery" ? true : undefined,
  });

  const resultsScrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const resultsHoverRef = useRef<TamaguiElement>(null);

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

  const loading = active && (waiting || search.isPending);

  const status =
    active && !loading
      ? buildSearchStatus({
          dictionary,
          results,
          categoryLabel,
          isError: search.isError,
        })
      : null;

  const empty = active && !loading && !search.isError && results.length === 0;

  const resultsWebScrollbar = useHoverScrollbar({
    scrollRef: resultsScrollRef,
    hoverRef: resultsHoverRef,
    orientation: "vertical",
    enabled: isWeb,
    refreshKey: !loading && !empty,
  });

  const resultsNativeScrollbar = useNativeScrollbar({
    enabled: !isWeb,
  });

  const resultsScrollbar = isWeb ? resultsWebScrollbar : resultsNativeScrollbar;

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
      minH={0}
      bg="bg"
      pb={insets.bottom + (media.xl ? 12 : 16)}
    >
      <PlayerDockLayout contentTopPadding={8} player={<PersistentPlayer />}>
        <YStack testID="mobile-search-content" flex={1} minH={0} px={media.xl ? 24 : 12} gap={12}>
          <SearchField value={query} onChange={setQuery} onClear={() => setQuery("")} />

          {active ? (
            <YStack flex={1} minH={0} gap={10}>
              {isWeb ? (
                <HorizontalDragScroll
                  areaTestID="mobile-search-filters-scroll-area"
                  scrollTestID="mobile-search-filters"
                  thumbTestID="mobile-search-filters-scroll-thumb"
                  gap={8}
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
                </HorizontalDragScroll>
              ) : (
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
              )}
              {loading ? <Skeleton width={140} height={12} testID="mobile-search-loading" /> : null}
              {!loading && status !== null ? (
                <XStack width="100%" minW={0}>
                  <FittedText
                    testID="mobile-search-status"
                    text={status}
                    maxFontSize={13}
                    minFontSize={9}
                    color="muted"
                    fontWeight="600"
                  />
                </XStack>
              ) : null}
              {loading ? (
                <YStack flex={1} minH={0} position="relative" style={{ paddingRight: 8 }}>
                  <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
                    <YStack gap={10} pb={16} testID="mobile-search-skeletons">
                      {Array.from({ length: skeletonCards }, (_, index) => (
                        <BusinessCardSkeleton key={index} />
                      ))}
                    </YStack>
                  </ScrollView>
                </YStack>
              ) : null}
              {!loading && empty ? (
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
                  <Text
                    color="muted"
                    fontSize={13}
                    lineHeight={1.5}
                    style={{ textAlign: "center" }}
                  >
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
              ) : null}
              {!loading && !empty ? (
                <YStack
                  ref={resultsHoverRef}
                  position="relative"
                  flex={1}
                  minH={0}
                  style={{ paddingRight: 8 }}
                >
                  <ScrollView
                    ref={resultsScrollRef}
                    testID="mobile-search-results-scroll"
                    flex={1}
                    minH={0}
                    showsVerticalScrollIndicator={false}
                    {...(isWeb ? {} : resultsNativeScrollbar.handlers)}
                  >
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
                  <ScrollbarThumb
                    testID="mobile-search-scroll-thumb"
                    orientation="vertical"
                    geometry={resultsScrollbar.geometry}
                    visible={resultsScrollbar.visible}
                    dragging={resultsScrollbar.dragging}
                    thumbRef={resultsScrollbar.thumbRef}
                  />
                </YStack>
              ) : null}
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
      </PlayerDockLayout>
    </YStack>
  );
}
