import type { SupportChatImage } from "@aqui-suena/ui";

const MAX_EDGE = 1024;
const MAX_BYTES = 2_000_000;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"] as const;

export function fitWithin(
  width: number,
  height: number,
  maxEdge = MAX_EDGE,
): { width: number; height: number } {
  const edge = Math.max(width, height);

  if (edge <= maxEdge || edge === 0) {
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }

  const scale = maxEdge / edge;

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new Error("image encoding failed"));
          return;
        }

        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

function toBase64(blob: Blob): Promise<string> {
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

export async function prepareSupportImage(file: File): Promise<SupportChatImage> {
  if (!(ACCEPTED as readonly string[]).includes(file.type)) {
    throw new Error("image type is not supported");
  }

  const bitmap = await createImageBitmap(file);
  const size = fitWithin(bitmap.width, bitmap.height);

  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext("2d");

  if (context === null) {
    throw new Error("image encoding failed");
  }

  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  let blob = await encode(canvas, 0.8);

  if (blob.size > MAX_BYTES) {
    blob = await encode(canvas, 0.55);
  }

  if (blob.size > MAX_BYTES) {
    throw new Error("image is too large");
  }

  return { mime: "image/jpeg", data: await toBase64(blob) };
}
