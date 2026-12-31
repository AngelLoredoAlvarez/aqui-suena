import {
  initialSpotUploadState,
  type SpotUploadState,
  spotUploadReducer,
} from "@aqui-suena/ui/spots/spot-upload-state";
import { describe, expect, it } from "vitest";

const SPOT = {
  uri: "blob:spot-1",
  fileName: "Spot desayunos.mp3",
  mimeType: "audio/mpeg",
  sizeBytes: 2048,
  durationSeconds: 24,
};

describe("spot upload state", () => {
  it("starts empty and moves through uploading to ready on success", () => {
    let state = initialSpotUploadState;
    expect(state).toEqual({ kind: "empty" });

    state = spotUploadReducer(state, {
      type: "upload-start",
      fileName: SPOT.fileName,
      previous: null,
    });
    expect(state).toEqual({
      kind: "uploading",
      fileName: SPOT.fileName,
      progress: 0,
      previous: null,
    });

    state = spotUploadReducer(state, { type: "upload-progress", progress: 62 });
    expect(state).toMatchObject({ kind: "uploading", progress: 62 });

    state = spotUploadReducer(state, { type: "upload-progress", progress: 140 });
    expect(state).toMatchObject({ kind: "uploading", progress: 100 });

    state = spotUploadReducer(state, { type: "upload-success", spot: SPOT });
    expect(state).toMatchObject({ kind: "ready", spot: SPOT, active: true });
  });

  it("moves to error on failure and retries through uploading", () => {
    let state = spotUploadReducer(initialSpotUploadState, {
      type: "upload-start",
      fileName: SPOT.fileName,
      previous: null,
    });

    state = spotUploadReducer(state, { type: "upload-error", fileName: SPOT.fileName });
    expect(state).toEqual({ kind: "error", fileName: SPOT.fileName });

    state = spotUploadReducer(state, {
      type: "upload-start",
      fileName: SPOT.fileName,
      previous: null,
    });
    expect(state.kind).toBe("uploading");
  });

  it("cancels a replacement back to the previous spot or back to empty", () => {
    const ready: SpotUploadState = { kind: "ready", spot: SPOT, active: false };

    let state = spotUploadReducer(ready, {
      type: "upload-start",
      fileName: "Nuevo.mp3",
      previous: { kind: "ready", spot: SPOT, active: false },
    });

    expect(state.kind).toBe("uploading");
    state = spotUploadReducer(state, { type: "upload-cancel" });
    expect(state).toEqual({ kind: "ready", spot: SPOT, active: false });

    const uploadingFirst = spotUploadReducer(initialSpotUploadState, {
      type: "upload-start",
      fileName: "Nuevo.mp3",
      previous: null,
    });

    expect(spotUploadReducer(uploadingFirst, { type: "upload-cancel" })).toEqual({ kind: "empty" });
  });

  it("toggles active and deletes a saved spot", () => {
    const ready: SpotUploadState = { kind: "ready", spot: SPOT, active: true };

    expect(spotUploadReducer(ready, { type: "toggle-active" })).toEqual({
      kind: "ready",
      spot: SPOT,
      active: false,
    });
    expect(spotUploadReducer(ready, { type: "delete" })).toEqual({ kind: "empty" });
  });

  it("ignores events that do not apply to the current state", () => {
    expect(spotUploadReducer(initialSpotUploadState, { type: "delete" })).toEqual({
      kind: "empty",
    });
    expect(
      spotUploadReducer(initialSpotUploadState, { type: "upload-progress", progress: 20 }),
    ).toEqual({ kind: "empty" });
  });
});
