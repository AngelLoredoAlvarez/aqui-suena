import { fitWithin } from "@aqui-suena/ui/shared/image-fit";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type PrepareImageBlobOptions = {
  readonly maxEdge: number;
  readonly maxBytes: number;
  readonly mimeType: "image/jpeg" | "image/png" | "image/webp";
  readonly initialQuality: number;
  readonly fallbackQuality: number;
};

export type PreparedImageBlob = {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
};

function encode(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new Error("image encoding failed"));
          return;
        }

        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

export function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");

      if (comma < 0) {
        reject(new Error("image encoding failed"));
        return;
      }

      resolve(result.slice(comma + 1));
    };

    reader.onerror = () => reject(new Error("image read failed"));
    reader.readAsDataURL(blob);
  });
}

export async function prepareImageBlob(
  file: Pick<File, "type">,
  options: PrepareImageBlobOptions,
): Promise<PreparedImageBlob> {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("image type is not supported");
  }

  const bitmap = await createImageBitmap(file as File);
  const size = fitWithin(bitmap.width, bitmap.height, options.maxEdge);

  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext("2d");

  if (context === null) {
    bitmap.close();
    throw new Error("image encoding failed");
  }

  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  let blob = await encode(canvas, options.mimeType, options.initialQuality);

  if (blob.size > options.maxBytes) {
    blob = await encode(canvas, options.mimeType, options.fallbackQuality);
  }

  if (blob.size > options.maxBytes) {
    throw new Error("image is too large");
  }

  return { blob, width: size.width, height: size.height };
}
