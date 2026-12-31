import { type SpotAudioSelection, spotAudioProblem } from "@aqui-suena/ui/spots/spot-audio";
import {
  initialSpotUploadState,
  type SpotReadyState,
  spotUploadReducer,
} from "@aqui-suena/ui/spots/spot-upload-state";
import { useCallback, useReducer, useRef, useState } from "react";

export type SpotAudioPicker = () => Promise<SpotAudioSelection | null>;

export type SpotAudioUploader = (
  selection: SpotAudioSelection,
  onProgress: (progress: number) => void,
) => Promise<SpotAudioSelection>;

export type UseSpotUploadSessionOptions = {
  readonly pickAudio: SpotAudioPicker;
  readonly uploadAudio?: SpotAudioUploader;
  readonly onSave?: (selection: SpotAudioSelection) => void;
};

const localPreviewUpload: SpotAudioUploader = async (selection, onProgress) => {
  onProgress(100);

  return selection;
};

export function useSpotUploadSession({
  pickAudio,
  uploadAudio = localPreviewUpload,
  onSave,
}: UseSpotUploadSessionOptions) {
  const [state, dispatch] = useReducer(spotUploadReducer, initialSpotUploadState);
  const [ownershipAccepted, setOwnershipAccepted] = useState(false);
  const [ownershipError, setOwnershipError] = useState(false);
  const stateRef = useRef(state);
  const lastSelectionRef = useRef<SpotAudioSelection | null>(null);
  const uploadTokenRef = useRef(0);

  stateRef.current = state;

  const toggleOwnership = useCallback((): void => {
    setOwnershipAccepted((current) => !current);
    setOwnershipError(false);
  }, []);

  const runUpload = useCallback(
    async (selection: SpotAudioSelection): Promise<void> => {
      const current = stateRef.current;
      const previous: SpotReadyState | null = current.kind === "ready" ? current : null;
      const token = ++uploadTokenRef.current;

      dispatch({ type: "upload-start", fileName: selection.fileName, previous });

      try {
        const uploaded = await uploadAudio(selection, (progress) => {
          if (uploadTokenRef.current === token) {
            dispatch({ type: "upload-progress", progress });
          }
        });

        if (uploadTokenRef.current === token) {
          dispatch({ type: "upload-success", spot: uploaded });
        }
      } catch {
        if (uploadTokenRef.current === token) {
          dispatch({ type: "upload-error", fileName: selection.fileName });
        }
      }
    },
    [uploadAudio],
  );

  const requestUpload = useCallback(async (): Promise<void> => {
    if (!ownershipAccepted) {
      setOwnershipError(true);
      return;
    }

    setOwnershipError(false);

    let selection: SpotAudioSelection | null;

    try {
      selection = await pickAudio();
    } catch {
      const current = stateRef.current;
      const previous: SpotReadyState | null = current.kind === "ready" ? current : null;
      const token = ++uploadTokenRef.current;

      dispatch({
        type: "upload-start",
        fileName: previous?.spot.fileName ?? "",
        previous,
      });

      if (uploadTokenRef.current === token) {
        dispatch({ type: "upload-error", fileName: previous?.spot.fileName ?? "" });
      }

      return;
    }

    if (selection === null) {
      return;
    }

    if (spotAudioProblem(selection) !== null) {
      const current = stateRef.current;
      const previous: SpotReadyState | null = current.kind === "ready" ? current : null;
      const token = ++uploadTokenRef.current;

      lastSelectionRef.current = null;
      dispatch({ type: "upload-start", fileName: selection.fileName, previous });

      if (uploadTokenRef.current === token) {
        dispatch({ type: "upload-error", fileName: selection.fileName });
      }

      return;
    }

    lastSelectionRef.current = selection;
    await runUpload(selection);
  }, [ownershipAccepted, pickAudio, runUpload]);

  const retry = useCallback(async (): Promise<void> => {
    if (!ownershipAccepted) {
      setOwnershipError(true);
      return;
    }

    const selection = lastSelectionRef.current;

    if (selection === null) {
      await requestUpload();
      return;
    }

    await runUpload(selection);
  }, [ownershipAccepted, requestUpload, runUpload]);

  const cancelUpload = useCallback((): void => {
    uploadTokenRef.current += 1;
    lastSelectionRef.current = null;
    dispatch({ type: "upload-cancel" });
  }, []);

  const deleteSpot = useCallback((): void => {
    uploadTokenRef.current += 1;
    lastSelectionRef.current = null;
    dispatch({ type: "delete" });
  }, []);

  const toggleActive = useCallback((): void => {
    dispatch({ type: "toggle-active" });
  }, []);

  const save = useCallback((): void => {
    if (!ownershipAccepted) {
      setOwnershipError(true);
      return;
    }

    if (stateRef.current.kind === "ready") {
      onSave?.(stateRef.current.spot);
    }
  }, [onSave, ownershipAccepted]);

  return {
    state,
    ownershipAccepted,
    ownershipError,
    toggleOwnership,
    requestUpload,
    replaceSpot: requestUpload,
    retry,
    cancelUpload,
    deleteSpot,
    toggleActive,
    save,
  };
}
