import { flyerDownloadName } from "@aqui-suena/ui/flyer-lightbox/download-name";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Linking, Platform } from "react-native";

export type FlyerSaveResult =
  | { readonly status: "saved" }
  | { readonly status: "denied"; readonly canAskAgain: boolean };

function needsPhotoPermission(): boolean {
  if (Platform.OS === "ios") {
    return true;
  }

  return Platform.OS === "android" && Number(Platform.Version) < 30;
}

async function cacheFlyer(imageUrl: string, name: string): Promise<File> {
  const destination = new File(Paths.cache, flyerDownloadName(name, imageUrl));

  if (destination.exists) {
    destination.delete();
  }

  return File.downloadFileAsync(imageUrl, destination);
}

export async function saveFlyerToLibrary(imageUrl: string, name: string): Promise<FlyerSaveResult> {
  const mediaLibrary = await import("expo-media-library/legacy");

  if (needsPhotoPermission()) {
    const permission = await mediaLibrary.requestPermissionsAsync(true, ["photo"]);

    if (permission.status !== "granted") {
      return { status: "denied", canAskAgain: permission.canAskAgain };
    }
  }

  const file = await cacheFlyer(imageUrl, name);

  await mediaLibrary.saveToLibraryAsync(file.uri);

  return { status: "saved" };
}

export async function shareFlyer(imageUrl: string, name: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    await Linking.openURL(imageUrl);

    return;
  }

  const file = await cacheFlyer(imageUrl, name);

  await Sharing.shareAsync(file.uri);
}
