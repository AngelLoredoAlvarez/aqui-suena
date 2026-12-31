import type { SpotAudioPreview } from "@aqui-suena/ui/spots/use-spot-audio-preview";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useCallback, useEffect } from "react";

export function useSpotAudioPreview(uri: string | null): SpotAudioPreview {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    if (uri === null) {
      player.pause();
      return;
    }

    player.replace({ uri });
  }, [player, uri]);

  const toggle = useCallback((): void => {
    if (uri === null) {
      return;
    }

    if (status.playing) {
      player.pause();
    } else {
      player.seekTo(0);
      player.play();
    }
  }, [player, status.playing, uri]);

  return { isPlaying: status.playing, toggle };
}
