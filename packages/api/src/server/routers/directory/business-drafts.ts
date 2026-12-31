import { saveBusinessDraftInputSchema } from "@aqui-suena/api/domain/directory/contracts/business-draft";
import {
  type BusinessDraft,
  type BusinessDraftRepository,
  normalizeBusinessDraft,
} from "@aqui-suena/api/domain/directory/model/business-draft";
import { protectedProcedure, router } from "@aqui-suena/api/server/trpc/trpc";

export type BusinessDraftsRouterDeps = {
  readonly draft: BusinessDraftRepository;
};

function serializeDraft(draft: BusinessDraft) {
  return {
    classification: draft.classification,
    details: draft.details,
    plan: draft.plan,
    flyer: draft.flyer,
    catalog: draft.catalog,
    updatedAt: draft.updatedAt.toISOString(),
  };
}

export function createBusinessDraftsRouter({ draft }: BusinessDraftsRouterDeps) {
  return router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const current = await draft.getByAccount(ctx.user.accountId);

      return current === null ? null : serializeDraft(current);
    }),

    save: protectedProcedure
      .input(saveBusinessDraftInputSchema)
      .mutation(async ({ ctx, input }) => {
        const saved = await draft.save(ctx.user.accountId, normalizeBusinessDraft(input));

        return serializeDraft(saved);
      }),
  });
}
