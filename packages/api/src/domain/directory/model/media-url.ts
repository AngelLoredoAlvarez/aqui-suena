import type { Media, MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";

export type MediaUrlSource = {
  readonly mediaId: string | null;
  readonly url: string | null;
};

export async function resolveMediaUrlFromRow(
  storage: ObjectStorage | undefined,
  row: Media | null,
  source: MediaUrlSource,
): Promise<string | null> {
  if (source.mediaId === null) {
    return source.url;
  }

  if (storage === undefined || row === null) {
    return null;
  }

  return storage.signedUrl(row.r2Key);
}

export async function resolveMediaUrl(
  media: MediaRepository,
  storage: ObjectStorage | undefined,
  source: MediaUrlSource,
): Promise<string | null> {
  if (source.mediaId === null) {
    return source.url;
  }

  if (storage === undefined) {
    return null;
  }

  return resolveMediaUrlFromRow(storage, await media.getById(source.mediaId), source);
}

export function buildPublicImageUrl(baseUrl: string, r2Key: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/images/${r2Key}`;
}

export function resolvePublicImageUrlFromRow(
  storage: ObjectStorage | undefined,
  baseUrl: string,
  row: Media | null,
  source: MediaUrlSource,
): string | null {
  if (source.mediaId === null) {
    return source.url;
  }

  if (storage === undefined || row === null) {
    return null;
  }

  return buildPublicImageUrl(baseUrl, row.r2Key);
}

export async function resolvePublicImageUrl(
  media: MediaRepository,
  storage: ObjectStorage | undefined,
  baseUrl: string,
  source: MediaUrlSource,
): Promise<string | null> {
  if (source.mediaId === null) {
    return source.url;
  }

  if (storage === undefined) {
    return null;
  }

  return resolvePublicImageUrlFromRow(
    storage,
    baseUrl,
    await media.getById(source.mediaId),
    source,
  );
}
