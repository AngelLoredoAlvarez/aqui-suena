import { useCallback, useEffect, useRef, useState } from "react";

export type SpotAudioPreview = {
  readonly isPlaying: boolean;
  readonly toggle: () => void;
};

export function useSpotAudioPreview(uri: string | null): SpotAudioPreview {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setIsPlaying(false);
    audioRef.current?.pause();
    audioRef.current = null;

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [uri]);

  const toggle = useCallback((): void => {
    if (uri === null) {
      return;
    }

    let audio = audioRef.current;

    if (audio === null) {
      audio = new Audio(uri);
      audio.addEventListener("ended", () => setIsPlaying(false));
      audioRef.current = audio;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    void audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [isPlaying, uri]);

  return { isPlaying, toggle };
}
