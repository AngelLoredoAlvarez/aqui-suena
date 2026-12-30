import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { XStack } from "tamagui";

export type FittedLabelProps = {
  text: string;
  maxFontSize?: number;
  minFontSize?: number;
  color?: "text" | "muted" | "onAccent" | "accent" | "ok" | "error";
  fontWeight?: "400" | "600" | "700";
  availableWidth?: number;
  testID?: string;
  textAlign?: "left" | "center" | "right";
  numberOfLines?: number;
  lineHeight?: number;
};

export function FittedLabel({
  text,
  maxFontSize = 13,
  minFontSize = 10,
  color = "muted",
  fontWeight,
  availableWidth,
  testID,
  textAlign,
  numberOfLines,
  lineHeight,
}: FittedLabelProps) {
  return (
    <XStack width="100%" minW={0}>
      <FittedText
        text={text}
        maxFontSize={maxFontSize}
        minFontSize={minFontSize}
        color={color}
        fontWeight={fontWeight}
        availableWidth={availableWidth}
        testID={testID}
        textAlign={textAlign}
        numberOfLines={numberOfLines}
        lineHeight={lineHeight}
      />
    </XStack>
  );
}
