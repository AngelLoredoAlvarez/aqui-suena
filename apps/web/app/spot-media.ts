import type { SpotAudioSelection } from "@aqui-suena/ui/spots/spot-audio";

function readAudioDuration(uri: string): Promise<number | null> {
  return new Promise((resolve) => {
    if (typeof Audio === "undefined") {
      resolve(null);

      return;
    }

    const audio = new Audio();

    const finish = (value: number | null): void => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("error", onError);
      audio.src = "";
      resolve(value);
    };

    const onLoaded = (): void => finish(Number.isFinite(audio.duration) ? audio.duration : null);
    const onError = (): void => finish(null);

    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("error", onError);
    audio.src = uri;
  });
}

export function pickSpotAudio(input: HTMLInputElement | null): Promise<SpotAudioSelection | null> {
  if (input === null) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const cleanup = (): void => {
      input.removeEventListener("change", handleChange);
      input.removeEventListener("cancel", handleCancel);
    };

    const handleCancel = (): void => {
      cleanup();
      resolve(null);
    };

    const handleChange = (): void => {
      cleanup();
      const file = input.files?.[0] ?? null;
      input.value = "";

      if (file === null) {
        resolve(null);
        return;
      }

      const uri = URL.createObjectURL(file);

      void readAudioDuration(uri).then((durationSeconds) => {
        resolve({
          uri,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          durationSeconds,
        });
      });
    };

    input.addEventListener("change", handleChange);
    input.addEventListener("cancel", handleCancel);
    input.click();
  });
}
