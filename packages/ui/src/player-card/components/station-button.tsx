import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, Text } from "tamagui";

export type StationButtonProps = {
  readonly stationName: string;
  readonly ariaLabel: string;
  readonly chevron: string;
  readonly onOpenSheet?: () => void;
  readonly availableWidth?: number;
};

export function StationButton({
  stationName,
  ariaLabel,
  chevron,
  onOpenSheet,
  availableWidth,
}: StationButtonProps) {
  return (
    <Button
      variant="quiet"
      testID="station-name"
      onPress={() => onOpenSheet?.()}
      aria-haspopup="listbox"
      aria-label={ariaLabel}
      paddingInline={0}
      paddingBlock={0}
      borderWidth={0}
      minH={32}
      gap={6}
      opacity={1}
      self="flex-start"
      maxW="100%"
      justify="flex-start"
    >
      <FittedText
        testID="station-name-label"
        text={stationName}
        maxFontSize={17}
        minFontSize={10}
        color="text"
        fontWeight="700"
        fill={false}
        availableWidth={availableWidth}
      />
      <Text fontSize={18} color="text" aria-hidden={true} data-testid="station-chevron">
        {chevron}
      </Text>
    </Button>
  );
}
