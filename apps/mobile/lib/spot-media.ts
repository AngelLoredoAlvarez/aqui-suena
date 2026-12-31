import type { SpotAudioSelection } from "@aqui-suena/ui/spots/spot-audio";
export async function pickSpotAudio(): Promise<SpotAudioSelection | null> {
  const DocumentPicker = await import("expo-document-picker");

  const result = await DocumentPicker.getDocumentAsync({
    type: "audio/mpeg",
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];

  if (asset === undefined) {
    return null;
  }

  return {
    uri: asset.uri,
    fileName: asset.name,
    mimeType: asset.mimeType ?? "audio/mpeg",
    sizeBytes: asset.size ?? null,
    durationSeconds: null,
  };
}
