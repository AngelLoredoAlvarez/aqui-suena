import type { SupportChatImage } from "@aqui-suena/ui";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

const MAX_EDGE = 1024;
const MAX_BYTES = 2_000_000;

function tooLarge(base64: string): boolean {
  return Math.ceil((base64.length * 3) / 4) > MAX_BYTES;
}

export async function pickSupportImage(): Promise<SupportChatImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    exif: false,
    quality: 1,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];

  if (asset === undefined) {
    return null;
  }

  const width = asset.width ?? 0;
  const height = asset.height ?? 0;
  const landscape = width >= height;

  const actions =
    Math.max(width, height) > MAX_EDGE
      ? [{ resize: landscape ? { width: MAX_EDGE } : { height: MAX_EDGE } }]
      : [];

  const image = await manipulateAsync(asset.uri, actions, {
    compress: 0.7,
    format: SaveFormat.JPEG,
    base64: true,
  });

  if (image.base64 === undefined) {
    return null;
  }

  if (!tooLarge(image.base64)) {
    return { mime: "image/jpeg", data: image.base64 };
  }

  const smaller = await manipulateAsync(
    asset.uri,
    [{ resize: landscape ? { width: 768 } : { height: 768 } }],
    { compress: 0.5, format: SaveFormat.JPEG, base64: true },
  );

  if (smaller.base64 === undefined || tooLarge(smaller.base64)) {
    throw new Error("image is too large");
  }

  return { mime: "image/jpeg", data: smaller.base64 };
}
