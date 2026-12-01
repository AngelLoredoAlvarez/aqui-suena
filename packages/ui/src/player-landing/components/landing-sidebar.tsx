import { BUSINESS_CATEGORY_ORDER, type BusinessCategory } from "@aqui-suena/api/categories";
import type { AdsCarouselItem, BusinessSearchItem } from "@aqui-suena/api/client";
import { useLocale } from "@aqui-suena/ui/i18n";
import {
  BusinessCard,
  type BusinessCardItem,
} from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import {
  type Filter,
  FilterChip,
} from "@aqui-suena/ui/player-landing/components/sidebar/filter-chip";
import { SearchField } from "@aqui-suena/ui/player-landing/components/sidebar/search-field";
import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { useRecentSearches } from "@aqui-suena/ui/search/hooks/use-recent-searches";
import { type RecentSearchStore, recentSearchKind } from "@aqui-suena/ui/search/recent-searches";
import { Icon } from "@aqui-suena/ui/shared";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useDragScroll } from "@aqui-suena/ui/shared/scrollbar/use-drag-scroll";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  XStack,
  YStack,
} from "tamagui";

const CATEGORY_ORDER = BUSINESS_CATEGORY_ORDER;

type ScrollViewElement = GetRef<typeof ScrollView>;

export function LandingSidebar({
  items,
  width,
  recentSearchStore,
}: {
  items: readonly AdsCarouselItem[];
  width: number;
  recentSearchStore?: RecentSearchStore;
}) {
  const { dictionary } = useLocale();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const { recent, remember } = useRecentSearches(recentSearchStore);
  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;
  const debouncedQuery = useDebouncedValue(trimmedQuery, 300);
  const waitingForDebounce = searching && debouncedQuery !== trimmedQuery;
  const categoryFilter: BusinessCategory | null = filter.startsWith("category:")
    ? (filter.slice("category:".length) as BusinessCategory)
    : null;
  const search = useBusinessSearch(
    {
      q: debouncedQuery,
      category: categoryFilter,
      openNow: filter === "open" ? true : undefined,
      delivery: filter === "delivery" ? true : undefined,
      limit: 20,
    },
    { enabled: searching && debouncedQuery.length > 0 },
  );
  const results = search.data ?? [];

  useEffect(() => {
    if (search.isSuccess === true && debouncedQuery.length > 0) {
      remember(debouncedQuery, recentSearchKind(debouncedQuery, dictionary));
    }
  }, [debouncedQuery, dictionary, remember, search.isSuccess]);

  const filtersScrollRef = useRef<ScrollViewElement>(null);
  const filtersHoverRef = useRef<TamaguiElement>(null);
  const listScrollRef = useRef<ScrollViewElement>(null);
  const listHoverRef = useRef<TamaguiElement>(null);
  const filtersScrollbar = useHoverScrollbar({
    scrollRef: filtersScrollRef,
    hoverRef: filtersHoverRef,
    orientation: "horizontal",
    enabled: isWeb,
  });
  const listScrollbar = useHoverScrollbar({
    scrollRef: listScrollRef,
    hoverRef: listHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });
  const filtersDrag = useDragScroll({ axis: "horizontal" });
  const listDrag = useDragScroll({ axis: "vertical" });

  const businesses = useMemo(() => {
    const seen = new Set<string>();

    return items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);

      return true;
    });
  }, [items]);

  const filters = useMemo(() => {
    const categories = (searching ? BUSINESS_CATEGORY_ORDER : CATEGORY_ORDER).filter((category) =>
      searching ? true : businesses.some((item) => item.category === category),
    );

    return [
      { key: "all" as const, label: dictionary.allFilter },
      ...categories.map((category) => ({
        key: `category:${category}` as Filter,
        label: dictionary.category(category),
      })),
      { key: "open" as const, label: dictionary.openNowFilter },
      { key: "delivery" as const, label: dictionary.deliveryFilter },
    ];
  }, [businesses, dictionary, searching]);

  const visible = businesses.filter((item) => {
    if (filter === "all") return true;
    if (filter === "open") return item.isOpen;
    if (filter === "delivery") return item.delivery;

    return item.category === filter.slice("category:".length);
  });

  const sourceLabel = (matched: readonly BusinessSearchItem[]): string => {
    if (matched.every((item) => item.match === "name")) return dictionary.searchSourceName;
    if (matched.every((item) => item.match === "product")) return dictionary.searchSourceProduct;
    if (matched.every((item) => item.match === "category")) return dictionary.searchSourceCategory;

    return dictionary.searchSourceMixed;
  };

  let searchStatus: string | null = null;

  if (searching) {
    if (waitingForDebounce || search.isPending) {
      searchStatus = dictionary.searching;
    } else if (search.isError) {
      searchStatus = dictionary.searchError;
    } else if (results.length === 0) {
      searchStatus = dictionary.searchNoResults;
    } else {
      const source =
        categoryFilter === null
          ? sourceLabel(results)
          : dictionary.searchCategory(dictionary.category(categoryFilter));

      searchStatus = `${dictionary.searchResults(results.length)} · ${source} · ${dictionary.paidPlansFirst}`;
    }
  }

  const cards: { item: BusinessCardItem; product: { name: string; price: number } | null }[] =
    searching
      ? results.map((item) => ({ item, product: item.product }))
      : visible.map((item) => ({ item, product: null }));
  const emptySearch =
    searching &&
    !waitingForDebounce &&
    !search.isPending &&
    !search.isError &&
    results.length === 0;
  const showRecentSearches = searchFocused && !searching && recent.length > 0;
  const linkSize = width >= 380 ? 12 : 11;

  const filterChips = (
    <XStack gap={8} pr={2} shrink={0}>
      {filters.map((entry) => (
        <FilterChip
          key={entry.key}
          filter={entry.key}
          label={entry.label}
          selected={filter === entry.key}
          onSelect={setFilter}
        />
      ))}
    </XStack>
  );

  const emptyState = (
    <YStack
      testID="sidebar-search-empty"
      gap={8}
      p={16}
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={20}
    >
      <Text color="text" fontWeight="700" fontSize={15}>
        {dictionary.searchNoResultsFor(trimmedQuery)}
      </Text>
      <Text color="muted" fontSize={13} lineHeight={1.4}>
        {dictionary.searchNoResultsHint}
      </Text>
      <Button
        testID="sidebar-search-empty-clear"
        type="button"
        self="flex-start"
        bg="surface2"
        borderWidth={1}
        borderColor="borderColor"
        rounded={999}
        minH={36}
        px={14}
        onPress={() => setQuery("")}
      >
        <Text color="text" fontWeight="700" fontSize={13}>
          {dictionary.clearSearch}
        </Text>
      </Button>
    </YStack>
  );

  const recentSearches = (
    <YStack testID="sidebar-recent-searches" gap={0}>
      <Text color="text" fontWeight="700" fontSize={18} mb={2}>
        {dictionary.recentSearches}
      </Text>
      {recent.map((entry) => {
        const kind = entry.kind ?? recentSearchKind(entry.term, dictionary);

        return (
          <Button
            key={entry.term}
            testID={`sidebar-recent-${entry.term}`}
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
            onPressIn={() => setQuery(entry.term)}
            onPress={() => setQuery(entry.term)}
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

  const listHeading =
    searchStatus === null ? (
      <Text color="text" fontWeight="700" fontSize={18}>
        {dictionary.businesses}
      </Text>
    ) : (
      <Text
        testID="sidebar-search-status"
        role="status"
        color="muted"
        fontSize={13}
        fontWeight="600"
      >
        {searchStatus}
      </Text>
    );

  let listContent = (
    <YStack gap={10} pr={2}>
      {cards.map((entry, index) => (
        <BusinessCard
          key={entry.item.id}
          item={entry.item}
          selected={index === 0}
          product={entry.product}
          showPlanBadge={searching}
          query={searching ? trimmedQuery : undefined}
        />
      ))}
    </YStack>
  );

  if (emptySearch) {
    listContent = emptyState;
  }

  if (showRecentSearches) {
    listContent = recentSearches;
  }

  return (
    <YStack testID="landing-sidebar" width={width} shrink={0} minH={0} gap={10}>
      <SearchField
        value={query}
        onChange={setQuery}
        onClear={() => setQuery("")}
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setSearchFocused(false)}
      />
      {isWeb ? (
        <YStack
          ref={filtersHoverRef}
          testID="landing-sidebar-filters-scroll-area"
          position="relative"
          width="100%"
          style={{ paddingBottom: 8 }}
        >
          <ScrollView
            ref={(node) => {
              filtersScrollRef.current = node;
              filtersDrag.scrollRef.current = node;
            }}
            testID="landing-sidebar-filters-scroll"
            className="hide-native-scrollbar"
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            width="100%"
            {...filtersDrag.handlers}
          >
            {filterChips}
          </ScrollView>
          <ScrollbarThumb
            testID="landing-sidebar-filters-scroll-thumb"
            orientation="horizontal"
            geometry={filtersScrollbar.geometry}
            visible={filtersScrollbar.visible}
            dragging={filtersScrollbar.dragging}
            thumbRef={filtersScrollbar.thumbRef}
          />
        </YStack>
      ) : (
        <ScrollView
          testID="landing-sidebar-filters-scroll"
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
          width="100%"
        >
          {filterChips}
        </ScrollView>
      )}
      {showRecentSearches ? null : listHeading}
      {isWeb ? (
        <YStack
          ref={listHoverRef}
          testID="landing-sidebar-scroll-area"
          position="relative"
          flex={1}
          minH={0}
          style={{ paddingRight: 8 }}
        >
          <ScrollView
            ref={(node) => {
              listScrollRef.current = node;
              listDrag.scrollRef.current = node;
            }}
            testID="landing-sidebar-scroll"
            className="hide-native-scrollbar"
            flex={1}
            minH={0}
            showsVerticalScrollIndicator={false}
            {...listDrag.handlers}
          >
            {listContent}
          </ScrollView>
          <ScrollbarThumb
            testID="landing-sidebar-scroll-thumb"
            orientation="vertical"
            geometry={listScrollbar.geometry}
            visible={listScrollbar.visible}
            dragging={listScrollbar.dragging}
            thumbRef={listScrollbar.thumbRef}
          />
        </YStack>
      ) : (
        <ScrollView
          testID="landing-sidebar-scroll"
          flex={1}
          minH={0}
          showsVerticalScrollIndicator={false}
        >
          {listContent}
        </ScrollView>
      )}
      <XStack flexWrap="wrap" gap={10} mt="auto" pt={6}>
        {[dictionary.privacyNotice, dictionary.termsAndConditions, dictionary.reportContent].map(
          (label) => (
            <Button
              key={label}
              type="button"
              bg="transparent"
              borderWidth={0}
              p={0}
              minH={24}
              onPress={() => {}}
            >
              <Text
                color="muted"
                fontSize={linkSize}
                fontWeight="600"
                textDecorationLine="underline"
              >
                {label}
              </Text>
            </Button>
          ),
        )}
      </XStack>
    </YStack>
  );
}
