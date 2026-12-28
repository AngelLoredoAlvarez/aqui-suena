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

type PxScale = Record<string | number, unknown>;

function toPxScale<T extends PxScale>(values: T): T {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, `${String(value)}px`]),
  ) as unknown as T;
}

function pinFontToPx<T extends { size: PxScale; lineHeight: PxScale }>(font: T): T {
  return {
    ...font,
    size: toPxScale(font.size),
    lineHeight: toPxScale(font.lineHeight),
  } as unknown as T;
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
