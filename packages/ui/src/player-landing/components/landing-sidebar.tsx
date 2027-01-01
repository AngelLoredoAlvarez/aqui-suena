import { BUSINESS_CATEGORY_ORDER, type BusinessCategory } from "@aqui-suena/api/categories";
import type { AdsCarouselItem } from "@aqui-suena/api/client/ads";
import { useLocale } from "@aqui-suena/ui/i18n";
import {
  BusinessCard,
  type BusinessCardItem,
} from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import { BusinessCardSkeleton } from "@aqui-suena/ui/player-landing/components/sidebar/business-card-skeleton";
import {
  type Filter,
  FilterChip,
} from "@aqui-suena/ui/player-landing/components/sidebar/filter-chip";
import { SearchField } from "@aqui-suena/ui/player-landing/components/sidebar/search-field";
import { usePlayerInsets } from "@aqui-suena/ui/player-landing/player-insets";
import { sidebarSkeletonCardCount } from "@aqui-suena/ui/player-landing/utils/skeleton-layout";
import { RecentSearchList } from "@aqui-suena/ui/search/components/recent-search-list";
import { SEARCH_DEBOUNCE_MS } from "@aqui-suena/ui/search/constants";
import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { useRecentSearches } from "@aqui-suena/ui/search/hooks/use-recent-searches";
import { type RecentSearchStore, recentSearchKind } from "@aqui-suena/ui/search/recent-searches";
import { buildSearchStatus } from "@aqui-suena/ui/search/search-status";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { HorizontalDragScroll } from "@aqui-suena/ui/shared/scrollbar/horizontal-drag-scroll";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useDragScroll } from "@aqui-suena/ui/shared/scrollbar/use-drag-scroll";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  useMedia,
  XStack,
  YStack,
} from "tamagui";

type ScrollViewElement = GetRef<typeof ScrollView>;

const SidebarCardRow = memo(function SidebarCardRow({
  item,
  selected,
  product,
  query,
  onSelect,
}: {
  item: BusinessCardItem;
  selected: boolean;
  product: { name: string; price: number } | null;
  query: string | undefined;
  onSelect: (businessId: string) => void;
}) {
  const handlePress = useCallback(() => onSelect(item.id), [item.id, onSelect]);

  return (
    <BusinessCard
      item={item}
      selected={selected}
      product={product}
      query={query}
      onPress={handlePress}
    />
  );
});

export function LandingSidebar({
  items,
  width,
  recentSearchStore,
  onSelectBusiness,
  loading = false,
}: {
  items: readonly AdsCarouselItem[];
  width: number;
  recentSearchStore?: RecentSearchStore;
  onSelectBusiness?: (businessId: string) => void;
  loading?: boolean;
}) {
  const { dictionary } = useLocale();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const { recent, remember } = useRecentSearches(recentSearchStore);
  const media = useMedia();
  const viewportHeight = useViewportHeight();
  const insets = usePlayerInsets();

  const skeletonCards = sidebarSkeletonCardCount({
    viewportHeight,
    desktop: media.xl,
    compact: !media.md,
    insetsTop: insets.top,
    insetsBottom: insets.bottom,
  });
  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;
  const debouncedQuery = useDebouncedValue(trimmedQuery, SEARCH_DEBOUNCE_MS);
  const waitingForDebounce = searching && debouncedQuery !== trimmedQuery;

  const categoryFilter: BusinessCategory | null = filter.startsWith("category:")
    ? (filter.slice("category:".length) as BusinessCategory)
    : null;

  const browsingCategory = !searching && categoryFilter !== null;
  const activeSearch = searching || browsingCategory;

  const search = useBusinessSearch(
    {
      q: debouncedQuery,
      category: categoryFilter,
      openNow: filter === "open" ? true : undefined,
      delivery: filter === "delivery" ? true : undefined,
    },
    { enabled: activeSearch },
  );
  const results = search.data ?? [];

  useEffect(() => {
    if (search.isSuccess === true && debouncedQuery.length > 0) {
      remember(debouncedQuery, recentSearchKind(debouncedQuery, dictionary));
    }
  }, [debouncedQuery, dictionary, remember, search.isSuccess]);

  const listScrollRef = useRef<ScrollViewElement>(null);
  const listHoverRef = useRef<TamaguiElement>(null);
  const listScrollbar = useHoverScrollbar({
    scrollRef: listScrollRef,
    hoverRef: listHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });
  const listDrag = useDragScroll({ axis: "vertical" });

  const businesses = useMemo(() => {
    const seen = new Set<string>();

    return items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);

      return true;
    });
  }, [items]);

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

  const visible = useMemo(
    () =>
      businesses.filter((item) => {
        if (filter === "all") return true;
        if (filter === "open") return item.isOpen;
        if (filter === "delivery") return item.delivery;

        return item.category === filter.slice("category:".length);
      }),
    [businesses, filter],
  );

  const loadingResults = activeSearch && (waitingForDebounce || search.isPending);
  const loadingList = loading && !activeSearch && businesses.length === 0;

  const searchStatus =
    activeSearch && !loadingResults
      ? buildSearchStatus({
          dictionary,
          results,
          categoryLabel: categoryFilter === null ? null : dictionary.category(categoryFilter),
          isError: search.isError,
        })
      : null;

  const cards = useMemo<
    { item: BusinessCardItem; product: { name: string; price: number } | null }[]
  >(
    () =>
      activeSearch
        ? results.map((item) => ({ item, product: item.product }))
        : visible.map((item) => ({ item, product: null })),
    [activeSearch, results, visible],
  );

  const handleSelectBusiness = useCallback(
    (businessId: string) => {
      setSelectedBusinessId(businessId);
      onSelectBusiness?.(businessId);
    },
    [onSelectBusiness],
  );

  const activeBusinessId = selectedBusinessId;

  const emptySearch = activeSearch && !loadingResults && !search.isError && results.length === 0;

  const showRecentSearches = searchFocused && !activeSearch && recent.length > 0;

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

  const clearSearch = (): void => {
    setQuery("");
    setFilter("all");
  };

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
        {searching ? dictionary.searchNoResultsFor(trimmedQuery) : dictionary.searchNoResults}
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
        onPress={clearSearch}
      >
        <Text color="text" fontWeight="700" fontSize={13}>
          {dictionary.clearSearch}
        </Text>
      </Button>
    </YStack>
  );

  const recentSearches = (
    <RecentSearchList testID="sidebar-recent-searches" recent={recent} onSelect={setQuery} />
  );

  const listHeading = (
    <>
      {loadingResults ? <Skeleton width={140} height={12} testID="landing-search-loading" /> : null}
      {!loadingResults && searchStatus === null ? (
        <Text color="text" fontWeight="700" fontSize={18}>
          {dictionary.businesses}
        </Text>
      ) : null}
      {!loadingResults && searchStatus !== null ? (
        <XStack width="100%" minW={0}>
          <FittedText
            testID="sidebar-search-status"
            text={searchStatus}
            maxFontSize={13}
            minFontSize={9}
            color="muted"
            fontWeight="600"
          />
        </XStack>
      ) : null}
    </>
  );

  let listContent = (
    <YStack gap={10} pr={2}>
      {cards.map((entry) => (
        <SidebarCardRow
          key={entry.item.id}
          item={entry.item}
          selected={entry.item.id === activeBusinessId}
          product={entry.product}
          query={searching ? trimmedQuery : undefined}
          onSelect={handleSelectBusiness}
        />
      ))}
    </YStack>
  );

  if (loadingResults) {
    listContent = (
      <YStack gap={10} pr={2} testID="landing-search-skeletons">
        {Array.from({ length: skeletonCards }, (_, index) => (
          <BusinessCardSkeleton key={index} />
        ))}
      </YStack>
    );
  } else if (loadingList) {
    listContent = (
      <YStack gap={10} pr={2} testID="landing-list-skeletons">
        {Array.from({ length: skeletonCards }, (_, index) => (
          <BusinessCardSkeleton key={index} />
        ))}
      </YStack>
    );
  } else if (emptySearch) {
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
        <HorizontalDragScroll
          areaTestID="landing-sidebar-filters-scroll-area"
          scrollTestID="landing-sidebar-filters-scroll"
          thumbTestID="landing-sidebar-filters-scroll-thumb"
          gap={8}
        >
          {filterChips}
        </HorizontalDragScroll>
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
    </YStack>
  );
}
