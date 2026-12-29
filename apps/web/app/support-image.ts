import type { SupportChatImage } from "@aqui-suena/ui";
import { fitWithin as fitImageWithin } from "@aqui-suena/ui/shared/image-fit";
import { prepareImageBlob, toBase64 } from "@aqui-suena/web/app/image-file";

const MAX_EDGE = 1024;
const MAX_BYTES = 2_000_000;

export function fitWithin(
  width: number,
  height: number,
  maxEdge = MAX_EDGE,
): { width: number; height: number } {
  return fitImageWithin(width, height, maxEdge);
}

export async function prepareSupportImage(file: File): Promise<SupportChatImage> {
  const { blob } = await prepareImageBlob(file, {
    maxEdge: MAX_EDGE,
    maxBytes: MAX_BYTES,
    mimeType: "image/jpeg",
    initialQuality: 0.8,
    fallbackQuality: 0.55,
  });

  return { mime: "image/jpeg", data: await toBase64(blob) };
}
