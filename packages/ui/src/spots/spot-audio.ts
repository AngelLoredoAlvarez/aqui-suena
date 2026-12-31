export const SPOT_AUDIO_MAX_DURATION_SECONDS = 30;
export const SPOT_AUDIO_MAX_SIZE_BYTES = 5 * 1024 * 1024;
export const SPOT_AUDIO_MIME_TYPE = "audio/mpeg";

export type SpotAudioSelection = {
  readonly uri: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number | null;
  readonly durationSeconds: number | null;
};

export type SpotAudioProblem = "type" | "size" | "duration";

export function spotAudioProblem(
  selection: Pick<SpotAudioSelection, "mimeType" | "sizeBytes" | "durationSeconds">,
): SpotAudioProblem | null {
  if (selection.mimeType.split(";")[0]?.trim().toLowerCase() !== SPOT_AUDIO_MIME_TYPE) {
    return "type";
  }

  if (
    selection.sizeBytes !== null &&
    (selection.sizeBytes <= 0 || selection.sizeBytes > SPOT_AUDIO_MAX_SIZE_BYTES)
  ) {
    return "size";
  }

  if (
    selection.durationSeconds !== null &&
    (selection.durationSeconds <= 0 || selection.durationSeconds > SPOT_AUDIO_MAX_DURATION_SECONDS)
  ) {
    return "duration";
  }

  return null;
}

export function formatSpotClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(clamped / 60);
  const remainder = clamped % 60;

  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}
