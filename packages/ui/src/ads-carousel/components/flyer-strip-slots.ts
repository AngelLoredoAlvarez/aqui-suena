import { neighborIndex } from "@aqui-suena/ui/ads-carousel/utils/strip-motion";

export type CarouselStripSlide = {
  readonly imageUrl: string;
  readonly alt: string;
};

export type FlyerStripMotion = {
  /** Bumps on every navigation or settle decision; `from` describes it. */
  readonly nonce: number;
  /** Strip transform to park at before settling to rest; null springs back. */
  readonly from: number | null;
};

export type SlideSlot<T extends CarouselStripSlide = CarouselStripSlide> = {
  readonly testID: string;
  readonly slot: -1 | 0 | 1;
  readonly item: T;
};

/**
 * The three strip slots around the current flyer. Before the panel is
 * measured, or with a single item, the strip shows the current flyer only.
 */
export function slidesFor<T extends CarouselStripSlide>(
  items: readonly T[],
  index: number,
  width: number,
  testIDPrefix = "flyer-strip",
): readonly SlideSlot<T>[] {
  const current = items[index];

  if (current === undefined) {
    return [];
  }

  if (width <= 0 || items.length <= 1) {
    return [{ testID: `${testIDPrefix}-slide-current`, slot: 0, item: current }];
  }

  const previous = items[neighborIndex(index, items.length, -1)];
  const next = items[neighborIndex(index, items.length, 1)];

  if (previous === undefined || next === undefined) {
    return [{ testID: `${testIDPrefix}-slide-current`, slot: 0, item: current }];
  }

  return [
    {
      testID: `${testIDPrefix}-slide-previous`,
      slot: -1,
      item: previous,
    },
    { testID: `${testIDPrefix}-slide-current`, slot: 0, item: current },
    {
      testID: `${testIDPrefix}-slide-next`,
      slot: 1,
      item: next,
    },
  ];
}
