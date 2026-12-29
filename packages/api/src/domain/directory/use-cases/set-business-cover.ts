import {
  assertAttachableMedia,
  deleteMediaAttachment,
} from "@aqui-suena/api/domain/directory/model/media-attachment";
import type { Photo, PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import { ConflictError, NotFoundError } from "@aqui-suena/api/shared/domain-error";

export type SetBusinessCoverDeps = {
  readonly photos: PhotoRepository;
  readonly media: MediaRepository;
  readonly storage: ObjectStorage | undefined;
};

export type SetBusinessCoverInput = {
  readonly accountId: string;
  readonly businessId: string;
  readonly mediaId: string;
};

async function replaceCoverMedia(
  deps: SetBusinessCoverDeps,
  current: Photo,
  mediaId: string,
): Promise<Photo> {
  const updated = await deps.photos.update(current.id, { mediaId });

  if (updated === null) {
    throw new NotFoundError("Photo not found");
  }

  await deleteMediaAttachment(deps.media, deps.storage, current.mediaId);

  return updated;
}

export async function setBusinessCover(
  deps: SetBusinessCoverDeps,
  input: SetBusinessCoverInput,
): Promise<Photo> {
  await assertAttachableMedia({
    media: deps.media,
    accountId: input.accountId,
    businessId: input.businessId,
    mediaId: input.mediaId,
    kind: "cover",
  });

  const current = await deps.photos.findByBusinessAndKind(input.businessId, "cover");

  if (current?.mediaId === input.mediaId) {
    return current;
  }

  if ((await deps.photos.findByMediaId(input.mediaId)) !== null) {
    throw new ConflictError("Media is already attached");
  }

  if (current !== null) {
    return replaceCoverMedia(deps, current, input.mediaId);
  }

  try {
    return await deps.photos.create({
      businessId: input.businessId,
      workEntryId: null,
      productId: null,
      kind: "cover",
      mediaId: input.mediaId,
    });
  } catch (error) {
    if (!(error instanceof ConflictError)) {
      throw error;
    }

    const raced = await deps.photos.findByBusinessAndKind(input.businessId, "cover");

    if (raced === null) {
      throw error;
    }

    return replaceCoverMedia(deps, raced, input.mediaId);
  }
}
