import type { BusinessMediaSelection } from "@aqui-suena/ui/business-registration/media";
import { BUSINESS_MEDIA_MAX_EDGE } from "@aqui-suena/ui/business-registration/media-constraints";
import { fitWithin } from "@aqui-suena/ui/shared/image-fit";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

function resizeActions(width: number, height: number) {
  if (Math.max(width, height) <= BUSINESS_MEDIA_MAX_EDGE) {
    return [];
  }

  const size = fitWithin(width, height, BUSINESS_MEDIA_MAX_EDGE);

  return [
    {
      resize: width >= height ? { width: size.width } : { height: size.height },
    },
  ];
}

export async function pickBusinessMedia(): Promise<BusinessMediaSelection | null> {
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

  const image = await manipulateAsync(
    asset.uri,
    resizeActions(asset.width ?? 0, asset.height ?? 0),
    { compress: 0.8, format: SaveFormat.WEBP },
  );

  return { uri: image.uri, mimeType: "image/webp" };
}
