import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { neighborIndex } from "@aqui-suena/ui/ads-carousel/utils/strip-motion";

export type FlyerStripMotion = {
  /** Bumps on every navigation or settle decision; `from` describes it. */
  readonly nonce: number;
  /** Strip transform to park at before settling to rest; null springs back. */
  readonly from: number | null;
};

export type SlideSlot = {
  readonly testID: string;
  readonly slot: -1 | 0 | 1;
  readonly item: AdsCarouselItem;
};

/**
 * The three strip slots around the current flyer. Before the panel is
 * measured, or with a single item, the strip shows the current flyer only.
 */
export function slidesFor(
  items: readonly AdsCarouselItem[],
  index: number,
  width: number,
): readonly SlideSlot[] {
  const current = items[index];

  if (!current) {
    return [];
  }

  if (width <= 0 || items.length <= 1) {
    return [{ testID: "flyer-strip-slide-current", slot: 0, item: current }];
  }

  const previous = items[neighborIndex(index, items.length, -1)];
  const next = items[neighborIndex(index, items.length, 1)];

  if (previous === undefined || next === undefined) {
    return [{ testID: "flyer-strip-slide-current", slot: 0, item: current }];
  }

  return [
    {
      testID: "flyer-strip-slide-previous",
      slot: -1,
      item: previous,
    },
    { testID: "flyer-strip-slide-current", slot: 0, item: current },
    {
      testID: "flyer-strip-slide-next",
      slot: 1,
      item: next,
    },
  ];
}
