import {
  createSystemFont,
  v5SystemFontLineHeight,
  v5SystemFontSizes,
} from "@tamagui/create-system-font";

const headingLineHeight = (size: number) => Math.round(size * 1.12 + 5);

const v5Scale = {
  sizes: v5SystemFontSizes,
  sizeLineHeight: v5SystemFontLineHeight,
};

function toPxScale<T extends Record<string | number, number>>(values: T): T {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === "number" ? `${value}px` : value,
    ]),
  ) as unknown as T;
}

function pinFontToPx<T extends { size: unknown; lineHeight?: unknown }>(font: T): T {
  const { size, lineHeight, ...rest } = font;
  const pinned = {
    ...rest,
    size: toPxScale(size as Record<string, number>),
    ...(lineHeight ? { lineHeight: toPxScale(lineHeight as Record<string, number>) } : null),
  };
  return pinned as unknown as T;
}

export const fonts = {
  body: pinFontToPx(createSystemFont(v5Scale)),
  heading: pinFontToPx(
    createSystemFont({
      ...v5Scale,
      font: {
        weight: {
          0: "600",
          6: "700",
          9: "800",
        },
      },
      sizeLineHeight: headingLineHeight,
    }),
  ),
};
