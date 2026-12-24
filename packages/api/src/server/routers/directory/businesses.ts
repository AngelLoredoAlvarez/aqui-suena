import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import { classificationProblem } from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  businessCategorySchema,
  businessSubcategorySchema,
  isOpenNow,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import { assertCanCreateBusiness } from "@aqui-suena/api/domain/plans/entitlements";
import { assertBusinessOwned } from "@aqui-suena/api/server/routers/directory/access";
import { idInput, requireFound } from "@aqui-suena/api/server/trpc/errors";
import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { NotFoundError, ValidationError } from "@aqui-suena/api/shared/domain-error";
import { cursorInputSchema, offsetInputSchema } from "@aqui-suena/api/shared/pagination/input";
import { PAGE_LIMIT_DEFAULT } from "@aqui-suena/api/shared/pagination/page";
import * as v from "valibot";

export type BusinessesRouterDeps = {
  readonly business: BusinessRepository;
  readonly subscription: SubscriptionRepository;
  readonly hour?: HourRepository;
  readonly now?: () => Date;
};

const classificationFields = {
  categoryOther: v.optional(
    v.nullable(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80))),
  ),
  subcategory: v.optional(v.nullable(businessSubcategorySchema)),
  subcategoryOther: v.optional(
    v.nullable(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80))),
  ),
};

const createBusinessInput = v.object({
  accountId: v.pipe(v.string(), v.minLength(1)),
  name: v.pipe(v.string(), v.minLength(1)),
  category: businessCategorySchema,
  ...classificationFields,
  phone: v.nullable(v.string()),
  email: v.nullable(v.pipe(v.string(), v.email())),
  address: v.nullable(v.string()),
  timezone: v.pipe(v.string(), v.minLength(1)),
  delivery: v.boolean(),
});

const updateBusinessInput = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  name: v.optional(v.pipe(v.string(), v.minLength(1))),
  category: v.optional(businessCategorySchema),
  ...classificationFields,
  phone: v.optional(v.nullable(v.string())),
  email: v.optional(v.nullable(v.pipe(v.string(), v.email()))),
  address: v.optional(v.nullable(v.string())),
  timezone: v.optional(v.pipe(v.string(), v.minLength(1))),
  delivery: v.optional(v.boolean()),
});

export function createBusinessesRouter(deps: BusinessesRouterDeps) {
  const { business: repository, subscription: subscriptionRepository, hour } = deps;

  const now = deps.now ?? (() => new Date());

  return router({
    list: publicProcedure
      .input(v.optional(cursorInputSchema, { limit: PAGE_LIMIT_DEFAULT }))
      .query(async ({ input }) => {
        return repository.list({ limit: input.limit, cursor: input.cursor ?? null });
      }),

    listMine: protectedProcedure
      .input(v.optional(offsetInputSchema, { limit: PAGE_LIMIT_DEFAULT, offset: 0 }))
      .query(async ({ input, ctx }) => {
        return repository.listByAccount({
          accountId: ctx.user.accountId,
          limit: input.limit,
          offset: input.offset,
        });
      }),

    getMine: protectedProcedure
      .input(idInput("Business id is required"))
      .query(async ({ input, ctx }) => {
        const business = await repository.getByIdForOwner(input.id);

        if (business === null || business.accountId !== ctx.user.accountId) {
          throw new NotFoundError("Business not found");
        }

        return business;
      }),

    getById: publicProcedure.input(idInput("Business id is required")).query(async ({ input }) => {
      const business = requireFound(await repository.getById(input.id), "Business not found");

      const hours = hour === undefined ? [] : await hour.listByBusiness(business.id);

      return {
        ...business,
        isOpen: isOpenNow(hours, business.timezone, now()),
      };
    }),

    create: protectedProcedure.input(createBusinessInput).mutation(async ({ input, ctx }) => {
      // Never trust a client-supplied accountId: a business always belongs to
      // the authenticated account.
      const accountId = ctx.user.accountId;
      const subscription = await subscriptionRepository.getActive(accountId);
      const plan = resolvePlan(subscription);

      const existing = await repository.listAllByAccount(accountId);

      assertCanCreateBusiness(plan, existing.length);

      const classification = {
        category: input.category,
        subcategory: input.subcategory ?? null,
        categoryOther: input.categoryOther ?? null,
        subcategoryOther: input.subcategoryOther ?? null,
      };
      const problem = classificationProblem(classification);

      if (problem !== null) {
        throw new ValidationError(problem);
      }

      return repository.create({ ...input, ...classification, accountId });
    }),

    update: protectedProcedure.input(updateBusinessInput).mutation(async ({ input, ctx }) => {
      const { id, ...rest } = input;

      await assertBusinessOwned(repository, ctx.user.accountId, id);

      const current = requireFound(await repository.getByIdForOwner(id), "Business not found");

      const classification = {
        category: rest.category ?? current.category,
        subcategory: rest.subcategory !== undefined ? rest.subcategory : current.subcategory,
        categoryOther:
          rest.categoryOther !== undefined ? rest.categoryOther : current.categoryOther,
        subcategoryOther:
          rest.subcategoryOther !== undefined ? rest.subcategoryOther : current.subcategoryOther,
      };

      const problem = classificationProblem(classification);

      if (problem !== null) {
        throw new ValidationError(problem);
      }

      return requireFound(await repository.update(id, rest), "Business not found");
    }),

    delete: protectedProcedure
      .input(idInput("Business id is required"))
      .mutation(async ({ input, ctx }) => {
        await assertBusinessOwned(repository, ctx.user.accountId, input.id);

        if (!(await repository.delete(input.id))) {
          throw new NotFoundError("Business not found");
        }

        return true;
      }),
  });
}
