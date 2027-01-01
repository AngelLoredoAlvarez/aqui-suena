import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import {
  assertAttachableMedia,
  deleteMediaAttachment,
} from "@aqui-suena/api/domain/directory/model/media-attachment";
import { resolveMediaUrl } from "@aqui-suena/api/domain/directory/model/media-url";
import type { Photo, PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import { setBusinessCover } from "@aqui-suena/api/domain/directory/use-cases/set-business-cover";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import {
  assertCanCreatePhoto,
  assertCanCreateProductPhoto,
  assertCanCreateWorkPhoto,
} from "@aqui-suena/api/domain/plans/entitlements";
import {
  assertBusinessOwned,
  assertBusinessVisible,
} from "@aqui-suena/api/server/routers/directory/access";
import { findOwned } from "@aqui-suena/api/server/routers/directory/child-resource";
import {
  type MediaIngestTriggerDeps,
  scheduleMediaIngest,
} from "@aqui-suena/api/server/routers/directory/media-ingest-trigger";
import { idInput, requireFound } from "@aqui-suena/api/server/trpc/errors";
import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { ConflictError, NotFoundError, ValidationError } from "@aqui-suena/api/shared/domain-error";
import { offsetPageEntries } from "@aqui-suena/api/shared/pagination/input";
import * as v from "valibot";

const photoKind = v.picklist(["logo", "product", "work"]);

const createPhotoInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  workEntryId: v.nullable(v.string()),
  productId: v.nullable(v.string()),
  kind: photoKind,
  mediaId: v.pipe(v.string(), v.minLength(1)),
});

const setCoverInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  mediaId: v.pipe(v.string(), v.minLength(1)),
});

const updatePhotoInput = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  workEntryId: v.optional(v.nullable(v.string())),
  productId: v.optional(v.nullable(v.string())),
  kind: v.optional(photoKind),
  mediaId: v.optional(v.pipe(v.string(), v.minLength(1))),
});

export type PhotosRouterDeps = MediaIngestTriggerDeps & {
  readonly photo: PhotoRepository;
  readonly business: BusinessRepository;
  readonly subscription: SubscriptionRepository;
  readonly media: MediaRepository;
  readonly storage: ObjectStorage | undefined;
};

export function createPhotosRouter(deps: PhotosRouterDeps) {
  const { photo: repository, business, subscription, media, storage } = deps;

  async function toView(item: Photo) {
    return { ...item, url: await resolveMediaUrl(media, storage, item) };
  }

  return router({
    listByBusiness: publicProcedure
      .input(
        v.object({
          businessId: v.pipe(v.string(), v.minLength(1)),
          ...offsetPageEntries,
        }),
      )
      .query(async ({ input }) => {
        await assertBusinessVisible(business, input.businessId);
        const page = await repository.listByBusiness(input);

        return { ...page, items: await Promise.all(page.items.map(toView)) };
      }),

    getById: publicProcedure.input(idInput("Photo id is required")).query(async ({ input }) => {
      const item = requireFound(await repository.getById(input.id), "Photo not found");
      await assertBusinessVisible(business, item.businessId);

      return toView(item);
    }),

    create: protectedProcedure.input(createPhotoInput).mutation(async ({ input, ctx }) => {
      await assertBusinessOwned(business, ctx.user.accountId, input.businessId);

      const plan = resolvePlan(await subscription.getActive(ctx.user.accountId));
      const photos = await repository.listAllByBusiness(input.businessId);

      assertCanCreatePhoto(plan, photos.length);

      if (input.kind === "product" && input.productId !== null) {
        const used = photos.filter((photo) => photo.productId === input.productId).length;

        assertCanCreateProductPhoto(plan, used);
      }

      if (input.kind === "work" && input.workEntryId !== null) {
        const used = photos.filter((photo) => photo.workEntryId === input.workEntryId).length;

        assertCanCreateWorkPhoto(plan, used);
      }

      await assertAttachableMedia({
        media,
        accountId: ctx.user.accountId,
        businessId: input.businessId,
        mediaId: input.mediaId,
        kind: "product-photo",
      });

      if ((await repository.findByMediaId(input.mediaId)) !== null) {
        throw new ConflictError("Media is already attached");
      }

      const created = await repository.create(input);

      scheduleMediaIngest(
        { ...deps, background: ctx.background },
        {
          mediaId: created.mediaId,
          businessId: created.businessId,
          accountId: ctx.user.accountId,
        },
      );

      return toView(created);
    }),

    setCover: protectedProcedure.input(setCoverInput).mutation(async ({ input, ctx }) => {
      await assertBusinessOwned(business, ctx.user.accountId, input.businessId);

      const cover = await setBusinessCover(
        { photos: repository, media, storage },
        {
          accountId: ctx.user.accountId,
          businessId: input.businessId,
          mediaId: input.mediaId,
        },
      );

      return toView(cover);
    }),

    update: protectedProcedure.input(updatePhotoInput).mutation(async ({ input, ctx }) => {
      const { id, ...rest } = input;

      await findOwned(
        (childId) => repository.getById(childId),
        business,
        ctx.user.accountId,
        id,
        "Photo not found",
      );

      const current = requireFound(await repository.getById(id), "Photo not found");

      if (current.kind === "cover") {
        throw new ValidationError("Covers are managed through photos.setCover");
      }

      const nextKind = rest.kind ?? current.kind;

      const nextProductId = rest.productId !== undefined ? rest.productId : current.productId;

      const nextWorkEntryId =
        rest.workEntryId !== undefined ? rest.workEntryId : current.workEntryId;

      const targetChanged =
        nextKind !== current.kind ||
        nextProductId !== current.productId ||
        nextWorkEntryId !== current.workEntryId;

      if (targetChanged && (nextKind === "product" || nextKind === "work")) {
        const plan = resolvePlan(await subscription.getActive(ctx.user.accountId));

        const others = (await repository.listAllByBusiness(current.businessId)).filter(
          (photo) => photo.id !== id,
        );

        if (nextKind === "product" && nextProductId !== null) {
          const used = others.filter((photo) => photo.productId === nextProductId).length;

          assertCanCreateProductPhoto(plan, used);
        }

        if (nextKind === "work" && nextWorkEntryId !== null) {
          const used = others.filter((photo) => photo.workEntryId === nextWorkEntryId).length;

          assertCanCreateWorkPhoto(plan, used);
        }
      }

      if (rest.mediaId !== undefined) {
        await assertAttachableMedia({
          media,
          accountId: ctx.user.accountId,
          businessId: current.businessId,
          mediaId: rest.mediaId,
          kind: "product-photo",
        });

        const attached = await repository.findByMediaId(rest.mediaId);

        if (attached !== null && attached.id !== id) {
          throw new ConflictError("Media is already attached");
        }
      }

      const updated = requireFound(await repository.update(id, rest), "Photo not found");

      if (
        rest.mediaId !== undefined &&
        current.mediaId !== null &&
        current.mediaId !== rest.mediaId
      ) {
        await deleteMediaAttachment(media, storage, current.mediaId);
      }

      const mediaContextChanged =
        current.mediaId !== updated.mediaId ||
        current.workEntryId !== updated.workEntryId ||
        current.productId !== updated.productId ||
        current.kind !== updated.kind;

      if (mediaContextChanged) {
        scheduleMediaIngest(
          { ...deps, background: ctx.background },
          {
            mediaId: updated.mediaId,
            businessId: updated.businessId,
            accountId: ctx.user.accountId,
          },
        );
      }

      return toView(updated);
    }),

    delete: protectedProcedure
      .input(idInput("Photo id is required"))
      .mutation(async ({ input, ctx }) => {
        await findOwned(
          (childId) => repository.getById(childId),
          business,
          ctx.user.accountId,
          input.id,
          "Photo not found",
        );

        const current = requireFound(await repository.getById(input.id), "Photo not found");

        if (!(await repository.delete(input.id))) {
          throw new NotFoundError("Photo not found");
        }

        await deleteMediaAttachment(media, storage, current.mediaId);

        return true;
      }),
  });
}
