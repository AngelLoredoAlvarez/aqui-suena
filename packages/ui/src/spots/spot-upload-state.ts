import type { SpotAudioSelection } from "@aqui-suena/ui/spots/spot-audio";

export type SpotUploadState =
  | { readonly kind: "empty" }
  | {
      readonly kind: "uploading";
      readonly fileName: string;
      readonly progress: number;
      readonly previous: SpotReadyState | null;
    }
  | { readonly kind: "error"; readonly fileName: string }
  | { readonly kind: "ready"; readonly spot: SpotAudioSelection; readonly active: boolean };

export type SpotReadyState = Extract<SpotUploadState, { kind: "ready" }>;

export type SpotUploadEvent =
  | {
      readonly type: "upload-start";
      readonly fileName: string;
      readonly previous: SpotReadyState | null;
    }
  | { readonly type: "upload-progress"; readonly progress: number }
  | { readonly type: "upload-success"; readonly spot: SpotAudioSelection }
  | { readonly type: "upload-error"; readonly fileName: string }
  | { readonly type: "upload-cancel" }
  | { readonly type: "delete" }
  | { readonly type: "toggle-active" };

export const initialSpotUploadState: SpotUploadState = { kind: "empty" };

export function spotUploadReducer(state: SpotUploadState, event: SpotUploadEvent): SpotUploadState {
  switch (event.type) {
    case "upload-start":
      return {
        kind: "uploading",
        fileName: event.fileName,
        progress: 0,
        previous: event.previous,
      };
    case "upload-progress":
      if (state.kind !== "uploading") {
        return state;
      }

      return {
        ...state,
        progress: Math.max(0, Math.min(100, Math.round(event.progress))),
      };
    case "upload-success":
      if (state.kind !== "uploading") {
        return state;
      }

      return { kind: "ready", spot: event.spot, active: true };
    case "upload-error":
      if (state.kind !== "uploading") {
        return state;
      }

      return { kind: "error", fileName: event.fileName };
    case "upload-cancel":
      if (state.kind !== "uploading") {
        return state;
      }

      return state.previous ?? { kind: "empty" };
    case "toggle-active":
      return state.kind === "ready" ? { ...state, active: !state.active } : state;
    case "delete":
      return state.kind === "ready" ? { kind: "empty" } : state;
  }
}
