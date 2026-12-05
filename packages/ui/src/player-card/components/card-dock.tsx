import { useLocale } from "@aqui-suena/ui/i18n";
import { PlaybackAction } from "@aqui-suena/ui/player-card/components/playback-action";
import { PositionToggle } from "@aqui-suena/ui/player-card/components/position-toggle";
import { StationButton } from "@aqui-suena/ui/player-card/components/station-button";
import { StatusRow } from "@aqui-suena/ui/player-card/components/status-indicator";
import type { PlayerCardProps } from "@aqui-suena/ui/player-card/player-card.types";
import { useEffect, useRef, useState } from "react";
import { isWeb, type TamaguiElement, useMedia, XStack, YStack } from "tamagui";

export function CardDock(props: PlayerCardProps) {
  const {
    stationName,
    listeners,
    status,
    onResume,
    onPause,
    onOpenSheet,
    sheetOpen,
    onTogglePosition,
  } = props;
  const { dictionary } = useLocale();
  const media = useMedia();
  const stationAriaLabel = dictionary.changeStation(stationName);
  const chevron = sheetOpen ? "▴" : "▾";
  const horizontalMargin = media.xl ? 24 : 12;
  const [textWidth, setTextWidth] = useState<number>();
  const textColRef = useRef<TamaguiElement>(null);

  useEffect(() => {
    if (!isWeb) return;

    const node = textColRef.current;

    if (!node || !("getBoundingClientRect" in node)) return;

    const element = node as unknown as HTMLElement;

    const update = (): void => {
      const measured = element.getBoundingClientRect().width;
      if (measured > 0) setTextWidth(measured);
    };

    update();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <XStack
      testID="player-dock"
      self="stretch"
      mx={horizontalMargin}
      items="center"
      gap={media.md ? 16 : 12}
      p={12}
      bg="surface"
      borderColor="borderColor"
      borderWidth={1}
      rounded={24}
    >
      <PlaybackAction status={status} onResume={onResume} onPause={onPause} />
      <YStack
        ref={textColRef}
        flex={1}
        gap={6}
        items="flex-start"
        onLayout={isWeb ? undefined : (event) => setTextWidth(event.nativeEvent.layout.width)}
      >
        <StatusRow status={status} listeners={listeners} dictionary={dictionary} />
        <StationButton
          stationName={stationName}
          ariaLabel={stationAriaLabel}
          chevron={chevron}
          onOpenSheet={onOpenSheet}
          availableWidth={textWidth === undefined ? undefined : Math.max(0, textWidth - 28)}
        />
      </YStack>
      {onTogglePosition ? (
        <PositionToggle label={dictionary.movePlayer} onToggle={onTogglePosition} />
      ) : null}
    </XStack>
  );
}
