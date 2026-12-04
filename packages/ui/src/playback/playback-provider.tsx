import { type PlayerStatus, usePlayer } from "@aqui-suena/player";
import { useExpoAudioDriver } from "@aqui-suena/ui/drivers";
import { useLocale } from "@aqui-suena/ui/i18n";
import { channelById } from "@aqui-suena/ui/player-landing/utils/test-channels";
import { selectedStationIdAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

export type PlaybackContextValue = {
  readonly status: PlayerStatus;
  readonly activeUrl: string | null;
  readonly pause: () => void;
  readonly resume: () => void;
  /** The landing activates playback so route loads without controls stay silent. */
  readonly activate: () => void;
};

const PlaybackContext = createContext<PlaybackContextValue | null>(null);

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const { dictionary } = useLocale();
  const [stationId] = useAtom(selectedStationIdAtom);
  const channel = channelById(stationId);
  const driver = useExpoAudioDriver();
  const [activated, setActivated] = useState(false);

  const { status, activeUrl, pause, resume } = usePlayer({
    urls: channel.urls,
    driver,
    nowPlaying: { title: channel.name, artist: dictionary.appTitle },
    autoplay: activated,
  });

  const activate = useCallback(() => {
    setActivated(true);
  }, []);

  const value = useMemo<PlaybackContextValue>(
    () => ({ status, activeUrl, pause, resume, activate }),
    [status, activeUrl, pause, resume, activate],
  );

  return <PlaybackContext.Provider value={value}>{children}</PlaybackContext.Provider>;
}

export function useOptionalPlayback(): PlaybackContextValue | null {
  return useContext(PlaybackContext);
}

export function usePlayback(): PlaybackContextValue {
  const value = useContext(PlaybackContext);

  if (!value) {
    throw new Error("usePlayback must be used inside <PlaybackProvider>");
  }

  return value;
}
