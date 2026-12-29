import { deviceFontScale } from "@aqui-suena/ui/shared/utils/device-font-scale";
import { fitNameFontSize } from "@aqui-suena/ui/shared/utils/fit-name-font-size";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { isWeb, type TamaguiTextElement, Text } from "tamagui";

export function FittedText({
  text,
  children,
  maxFontSize,
  minFontSize,
  color,
  fontWeight,
  testID,
  fill = true,
  availableWidth,
  textAlign = "left",
  textDecorationLine,
  numberOfLines = 1,
  lineHeight,
}: {
  text: string;
  children?: ReactNode;
  maxFontSize: number;
  minFontSize: number;
  color: "text" | "muted" | "onAccent" | "accent" | "ok" | "error";
  fontWeight?: "400" | "600" | "700";
  testID?: string;
  fill?: boolean;
  availableWidth?: number;
  textAlign?: "left" | "center" | "right";
  textDecorationLine?: "underline" | "none";
  numberOfLines?: number;
  lineHeight?: number;
}) {
  const [width, setWidth] = useState<number>();
  const ref = useRef<TamaguiTextElement>(null);
  const measured = availableWidth ?? width;
  const available = measured === undefined ? undefined : measured / deviceFontScale;
  const fontSize = fitNameFontSize(text, available, maxFontSize, minFontSize, numberOfLines);

  useEffect(() => {
    if (!isWeb) return;

    const node = ref.current;
    if (!node || !("getBoundingClientRect" in node)) return;

    const element = node as unknown as HTMLElement;
    const update = (): void => {
      const measured = element.getBoundingClientRect().width;
      if (measured > 0) setWidth(measured);
    };

    update();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <Text
      ref={ref}
      testID={testID}
      numberOfLines={numberOfLines}
      ellipsizeMode="tail"
      style={{ textAlign }}
      color={color}
      fontWeight={fontWeight}
      fontSize={fontSize}
      lineHeight={lineHeight}
      textDecorationLine={textDecorationLine}
      flex={fill ? 1 : undefined}
      grow={fill ? undefined : 0}
      shrink={fill ? undefined : 1}
      minW={0}
      onLayout={isWeb ? undefined : (event) => setWidth(event.nativeEvent.layout.width)}
    >
      {children ?? text}
    </Text>
  );
}
