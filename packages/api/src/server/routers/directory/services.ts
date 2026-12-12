import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { ServiceRepository } from "@aqui-suena/api/domain/directory/model/service";
import { assertCanCreateService } from "@aqui-suena/api/domain/plans/entitlements";
import {
  assertBusinessOwned,
  assertBusinessVisible,
} from "@aqui-suena/api/server/routers/directory/access";
import { findOwned } from "@aqui-suena/api/server/routers/directory/child-resource";
import { idInput, requireFound } from "@aqui-suena/api/server/trpc/errors";
import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { NotFoundError } from "@aqui-suena/api/shared/domain-error";
import { offsetPageEntries } from "@aqui-suena/api/shared/pagination/input";
import * as v from "valibot";

const createServiceInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  name: v.pipe(v.string(), v.minLength(1)),
  description: v.nullable(v.string()),
  basePrice: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(0))),
});

const updateServiceInput = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  name: v.optional(v.pipe(v.string(), v.minLength(1))),
  description: v.optional(v.nullable(v.string())),
  basePrice: v.optional(v.nullable(v.pipe(v.number(), v.integer(), v.minValue(0)))),
});

export type ServicesRouterDeps = {
  readonly service: ServiceRepository;
  readonly business: BusinessRepository;
  readonly subscription: SubscriptionRepository;
};

export function createServicesRouter(deps: ServicesRouterDeps) {
  const { service: repository, business, subscription } = deps;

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

        return repository.listByBusiness(input);
      }),

    getById: publicProcedure.input(idInput("Service id is required")).query(async ({ input }) => {
      const item = requireFound(await repository.getById(input.id), "Service not found");

      await assertBusinessVisible(business, item.businessId);

      return item;
    }),

    create: protectedProcedure.input(createServiceInput).mutation(async ({ input, ctx }) => {
      await assertBusinessOwned(business, ctx.user.accountId, input.businessId);

      const plan = resolvePlan(await subscription.getActive(ctx.user.accountId));

      const used = (await repository.listAllByBusiness(input.businessId)).length;

      assertCanCreateService(plan, used);

      return repository.create(input);
    }),

    update: protectedProcedure.input(updateServiceInput).mutation(async ({ input, ctx }) => {
      const { id, ...rest } = input;

      await findOwned(
        (childId) => repository.getById(childId),
        business,
        ctx.user.accountId,
        id,
        "Service not found",
      );

      return requireFound(await repository.update(id, rest), "Service not found");
    }),

    delete: protectedProcedure
      .input(idInput("Service id is required"))
      .mutation(async ({ input, ctx }) => {
        await findOwned(
          (childId) => repository.getById(childId),
          business,
          ctx.user.accountId,
          input.id,
          "Service not found",
        );

        if (!(await repository.delete(input.id))) {
          throw new NotFoundError("Service not found");
        }

        return true;
      }),
  });
}
