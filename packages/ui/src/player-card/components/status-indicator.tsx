import type { PlayerCardStatus } from "@aqui-suena/ui/player-card/player-card.types";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { XStack } from "tamagui";

export type StatusDictionary = {
  readonly playing: string;
  readonly paused: string;
  readonly loading: string;
  readonly signalUnavailable: string;
  readonly tapToPlay: string;
  readonly tapToEnableSound: string;
  readonly listening: (count: number) => string;
};

export function statusDotColor(
  status: PlayerCardStatus,
): "ok" | "accent" | "borderColor" | "error" | null {
  switch (status) {
    case "idle":
      return null;
    case "playing":
      return "ok";
    case "paused":
      return "accent";
    case "loading":
      return "borderColor";
    case "error":
      return "error";
    case "blocked":
      return null;
  }
}

export function statusLabel(status: PlayerCardStatus, dictionary: StatusDictionary): string | null {
  switch (status) {
    case "playing":
      return dictionary.playing;
    case "paused":
      return dictionary.paused;
    case "loading":
      return dictionary.loading;
    case "error":
      return dictionary.signalUnavailable;
    case "idle":
      return dictionary.tapToPlay;
    case "blocked":
      return dictionary.tapToEnableSound;
  }
}

export function StatusRow({
  status,
  listeners,
  dictionary,
}: {
  status: PlayerCardStatus;
  listeners: number | null;
  dictionary: StatusDictionary;
}) {
  const dot = statusDotColor(status);
  const label = statusLabel(status, dictionary);
  const statusText =
    status === "playing" && listeners !== null
      ? `${dictionary.playing} · ${dictionary.listening(listeners)}`
      : label;

  return (
    <XStack self="stretch" items="center" gap={2} minW={0}>
      {dot ? <XStack testID="status-dot" width={10} height={10} rounded={100} bg={dot} /> : null}
      {statusText ? (
        <FittedText
          testID="status-label"
          text={statusText}
          maxFontSize={13}
          minFontSize={9}
          color="muted"
        />
      ) : null}
    </XStack>
  );
}
