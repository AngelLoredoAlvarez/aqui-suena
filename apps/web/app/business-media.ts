import type { BusinessMediaSelection } from "@aqui-suena/ui/business-registration/media";
import {
  BUSINESS_MEDIA_MAX_BYTES,
  BUSINESS_MEDIA_MAX_EDGE,
} from "@aqui-suena/ui/business-registration/media-constraints";
import { prepareImageBlob, toBase64 } from "@aqui-suena/web/app/image-file";

export async function prepareBusinessImage(file: File): Promise<BusinessMediaSelection> {
  const { blob } = await prepareImageBlob(file, {
    maxEdge: BUSINESS_MEDIA_MAX_EDGE,
    maxBytes: BUSINESS_MEDIA_MAX_BYTES,
    mimeType: "image/webp",
    initialQuality: 0.8,
    fallbackQuality: 0.55,
  });

  const mimeType = blob.type.length > 0 ? blob.type : "image/webp";

  return {
    uri: `data:${mimeType};base64,${await toBase64(blob)}`,
    mimeType,
  };
}

export function pickBusinessImage(
  input: HTMLInputElement | null,
): Promise<BusinessMediaSelection | null> {
  if (input === null) {
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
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

      prepareBusinessImage(file).then(resolve, reject);
    };

    input.addEventListener("change", handleChange);
    input.addEventListener("cancel", handleCancel);
    input.click();
  });
}
