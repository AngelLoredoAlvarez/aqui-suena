import {
  formatSpotClock,
  SPOT_AUDIO_MAX_DURATION_SECONDS,
  SPOT_AUDIO_MAX_SIZE_BYTES,
  spotAudioProblem,
} from "@aqui-suena/ui/spots/spot-audio";
import { describe, expect, it } from "vitest";

describe("spot audio validation", () => {
  it("accepts a valid mp3 within size and duration limits", () => {
    expect(
      spotAudioProblem({
        mimeType: "audio/mpeg",
        sizeBytes: 2 * 1024 * 1024,
        durationSeconds: 24,
      }),
    ).toBeNull();
    expect(
      spotAudioProblem({
        mimeType: "audio/mpeg",
        sizeBytes: SPOT_AUDIO_MAX_SIZE_BYTES,
        durationSeconds: SPOT_AUDIO_MAX_DURATION_SECONDS,
      }),
    ).toBeNull();
  });

  it("allows unknown size or duration when the platform cannot read them", () => {
    expect(
      spotAudioProblem({ mimeType: "audio/mpeg", sizeBytes: null, durationSeconds: null }),
    ).toBeNull();
  });

  it("rejects non-mp3 audio, oversized files and long or empty audio", () => {
    expect(spotAudioProblem({ mimeType: "audio/wav", sizeBytes: 100, durationSeconds: 10 })).toBe(
      "type",
    );
    expect(spotAudioProblem({ mimeType: "audio/mpeg", sizeBytes: 0, durationSeconds: 10 })).toBe(
      "size",
    );
    expect(
      spotAudioProblem({
        mimeType: "audio/mpeg",
        sizeBytes: SPOT_AUDIO_MAX_SIZE_BYTES + 1,
        durationSeconds: 10,
      }),
    ).toBe("size");
    expect(spotAudioProblem({ mimeType: "audio/mpeg", sizeBytes: 100, durationSeconds: 31 })).toBe(
      "duration",
    );
    expect(spotAudioProblem({ mimeType: "audio/mpeg", sizeBytes: 100, durationSeconds: 0 })).toBe(
      "duration",
    );
  });

  it("formats durations as m:ss", () => {
    expect(formatSpotClock(0)).toBe("0:00");
    expect(formatSpotClock(24)).toBe("0:24");
    expect(formatSpotClock(65)).toBe("1:05");
    expect(formatSpotClock(30.9)).toBe("0:30");
  });
});
