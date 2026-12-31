// @vitest-environment jsdom

import type { SpotAudioSelection } from "@aqui-suena/ui/spots/spot-audio";
import {
  type SpotAudioUploader,
  useSpotUploadSession,
} from "@aqui-suena/ui/spots/use-spot-upload-session";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const MP3: SpotAudioSelection = {
  uri: "blob:spot-1",
  fileName: "Spot desayunos.mp3",
  mimeType: "audio/mpeg",
  sizeBytes: 2048,
  durationSeconds: 24,
};

describe("useSpotUploadSession", () => {
  it("requires the ownership declaration before picking or uploading", async () => {
    const pickAudio = vi.fn(async () => MP3);
    const { result } = renderHook(() => useSpotUploadSession({ pickAudio }));

    await act(async () => {
      await result.current.requestUpload();
    });

    expect(pickAudio).not.toHaveBeenCalled();
    expect(result.current.ownershipError).toBe(true);

    act(() => result.current.toggleOwnership());

    expect(result.current.ownershipAccepted).toBe(true);
    expect(result.current.ownershipError).toBe(false);
  });

  it("uploads a valid selection and reaches ready after progress", async () => {
    const pickAudio = vi.fn(async () => MP3);

    const uploadAudio = vi.fn(
      async (selection: SpotAudioSelection, onProgress: (value: number) => void) => {
        onProgress(62);
        return selection;
      },
    );

    const { result } = renderHook(() => useSpotUploadSession({ pickAudio, uploadAudio }));

    act(() => result.current.toggleOwnership());
    await act(async () => {
      await result.current.requestUpload();
    });

    expect(uploadAudio).toHaveBeenCalledWith(MP3, expect.any(Function));
    expect(result.current.state).toEqual({ kind: "ready", spot: MP3, active: true });
  });

  it("goes to the error state for invalid audio and retries by picking again", async () => {
    const pickAudio = vi
      .fn<() => Promise<SpotAudioSelection | null>>()
      .mockResolvedValueOnce({ ...MP3, durationSeconds: 31 })
      .mockResolvedValueOnce(MP3);

    const uploadAudio = vi.fn(async (selection: SpotAudioSelection) => selection);
    const { result } = renderHook(() => useSpotUploadSession({ pickAudio, uploadAudio }));

    act(() => result.current.toggleOwnership());
    await act(async () => {
      await result.current.requestUpload();
    });

    expect(result.current.state).toEqual({ kind: "error", fileName: MP3.fileName });
    expect(uploadAudio).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.retry();
    });

    await waitFor(() => expect(result.current.state.kind).toBe("ready"));
    expect(pickAudio).toHaveBeenCalledTimes(2);
  });

  it("retries a failed upload with the same file", async () => {
    const pickAudio = vi.fn(async () => MP3);

    const uploadAudio = vi
      .fn<() => Promise<SpotAudioSelection>>()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(MP3);

    const { result } = renderHook(() => useSpotUploadSession({ pickAudio, uploadAudio }));

    act(() => result.current.toggleOwnership());
    await act(async () => {
      await result.current.requestUpload();
    });
    expect(result.current.state).toEqual({ kind: "error", fileName: MP3.fileName });

    await act(async () => {
      await result.current.retry();
    });

    await waitFor(() =>
      expect(result.current.state).toEqual({ kind: "ready", spot: MP3, active: true }),
    );
    expect(pickAudio).toHaveBeenCalledTimes(1);
    expect(uploadAudio).toHaveBeenCalledTimes(2);
  });

  it("cancels a replacement back to the previous spot and deletes saved spots", async () => {
    const pickAudio = vi.fn(async () => ({ ...MP3, fileName: "Nuevo.mp3" }));
    let release: (() => void) | null = null;

    const uploadAudio = vi
      .fn<SpotAudioUploader>()
      .mockResolvedValueOnce(MP3)
      .mockImplementationOnce(
        (selection) =>
          new Promise<SpotAudioSelection>((resolve) => {
            release = () => resolve(selection);
          }),
      );

    const { result } = renderHook(() => useSpotUploadSession({ pickAudio, uploadAudio }));

    act(() => result.current.toggleOwnership());
    await act(async () => {
      await result.current.requestUpload();
    });

    const firstSpot = result.current.state.kind === "ready" ? result.current.state.spot : null;

    let replacePromise: Promise<void> | undefined;
    await act(async () => {
      replacePromise = result.current.replaceSpot();
    });
    expect(result.current.state.kind).toBe("uploading");

    act(() => result.current.cancelUpload());
    expect(result.current.state).toEqual({ kind: "ready", spot: firstSpot, active: true });

    act(() => release?.());
    await act(async () => {
      await replacePromise;
    });

    act(() => result.current.deleteSpot());
    expect(result.current.state).toEqual({ kind: "empty" });
  });

  it("toggles active and saves only when ownership is accepted", async () => {
    const onSave = vi.fn();

    const { result } = renderHook(() =>
      useSpotUploadSession({
        pickAudio: async () => MP3,
        uploadAudio: async (selection) => selection,
        onSave,
      }),
    );

    act(() => result.current.toggleOwnership());
    await act(async () => {
      await result.current.requestUpload();
    });
    act(() => result.current.toggleActive());
    expect(result.current.state).toMatchObject({ kind: "ready", active: false });

    act(() => result.current.save());
    expect(onSave).toHaveBeenCalledWith(MP3);

    act(() => result.current.toggleOwnership());
    act(() => result.current.save());
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(result.current.ownershipError).toBe(true);
  });
});
