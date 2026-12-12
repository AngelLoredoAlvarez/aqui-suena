import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import {
  assertCanCreateProduct,
  isWithinProductQuota,
  UPGRADE_HINTS,
} from "@aqui-suena/api/domain/plans/entitlements";
import {
  assertBusinessOwned,
  assertBusinessVisible,
} from "@aqui-suena/api/server/routers/directory/access";
import { findOwned } from "@aqui-suena/api/server/routers/directory/child-resource";
import { idInput, requireFound } from "@aqui-suena/api/server/trpc/errors";
import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { NotFoundError } from "@aqui-suena/api/shared/domain-error";
import { offsetPageEntries } from "@aqui-suena/api/shared/pagination/input";
import { TRPCError } from "@trpc/server";
import * as v from "valibot";

const createProductInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  name: v.pipe(v.string(), v.minLength(1)),
  description: v.nullable(v.string()),
  price: v.pipe(v.number(), v.integer(), v.minValue(1)),
});

const updateProductInput = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  name: v.optional(v.pipe(v.string(), v.minLength(1))),
  description: v.optional(v.nullable(v.string())),
  price: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
});

export type ProductsRouterDeps = {
  readonly product: ProductRepository;
  readonly business: BusinessRepository;
  readonly subscription: SubscriptionRepository;
};

export function createProductsRouter(deps: ProductsRouterDeps) {
  const { product: repository, business, subscription: subscriptionRepository } = deps;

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

    getById: publicProcedure.input(idInput("Product id is required")).query(async ({ input }) => {
      const item = requireFound(await repository.getById(input.id), "Product not found");

      await assertBusinessVisible(business, item.businessId);

      return item;
    }),

    create: protectedProcedure.input(createProductInput).mutation(async ({ input, ctx }) => {
      // Ownership first: a foreign or missing business must answer NOT_FOUND
      // before any plan check, so the response never reveals that it exists.
      await assertBusinessOwned(business, ctx.user.accountId, input.businessId);

      const plan = resolvePlan(await subscriptionRepository.getActive(ctx.user.accountId));

      assertCanCreateProduct(plan);

      const used = (await repository.listAllByBusiness(input.businessId)).length;

      if (!isWithinProductQuota(plan, used)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `UPGRADE_REQUIRED: ${UPGRADE_HINTS.productCreate}`,
        });
      }

      return repository.create(input);
    }),

    update: protectedProcedure.input(updateProductInput).mutation(async ({ input, ctx }) => {
      const { id, ...rest } = input;

      await findOwned(
        (childId) => repository.getById(childId),
        business,
        ctx.user.accountId,
        id,
        "Product not found",
      );

      return requireFound(await repository.update(id, rest), "Product not found");
    }),

    delete: protectedProcedure
      .input(idInput("Product id is required"))
      .mutation(async ({ input, ctx }) => {
        await findOwned(
          (childId) => repository.getById(childId),
          business,
          ctx.user.accountId,
          input.id,
          "Product not found",
        );

        if (!(await repository.delete(input.id))) {
          throw new NotFoundError("Product not found");
        }

        return true;
      }),
  });
}
