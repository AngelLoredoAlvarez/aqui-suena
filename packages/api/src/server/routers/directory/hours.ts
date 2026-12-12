import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import {
  assertBusinessOwned,
  assertBusinessVisible,
} from "@aqui-suena/api/server/routers/directory/access";
import { findOwned } from "@aqui-suena/api/server/routers/directory/child-resource";
import { idInput, requireFound } from "@aqui-suena/api/server/trpc/errors";
import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { NotFoundError } from "@aqui-suena/api/shared/domain-error";
import * as v from "valibot";

const createHourInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  day: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6)),
  openMinute: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1439)),
  closeMinute: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1439)),
});

const updateHourInput = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  day: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6))),
  openMinute: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1439))),
  closeMinute: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1439))),
});

export type HoursRouterDeps = {
  readonly hour: HourRepository;
  readonly business: BusinessRepository;
};

export function createHoursRouter(deps: HoursRouterDeps) {
  const { hour: repository, business } = deps;

  return router({
    listByBusiness: publicProcedure
      .input(v.object({ businessId: v.pipe(v.string(), v.minLength(1)) }))
      .query(async ({ input }) => {
        await assertBusinessVisible(business, input.businessId);

        return repository.listByBusiness(input.businessId);
      }),

    getById: publicProcedure.input(idInput("Hour id is required")).query(async ({ input }) => {
      const item = requireFound(await repository.getById(input.id), "Hour not found");

      await assertBusinessVisible(business, item.businessId);

      return item;
    }),

    create: protectedProcedure.input(createHourInput).mutation(async ({ input, ctx }) => {
      await assertBusinessOwned(business, ctx.user.accountId, input.businessId);

      return repository.create(input);
    }),

    update: protectedProcedure.input(updateHourInput).mutation(async ({ input, ctx }) => {
      const { id, ...rest } = input;

      await findOwned(
        (childId) => repository.getById(childId),
        business,
        ctx.user.accountId,
        id,
        "Hour not found",
      );

      return requireFound(await repository.update(id, rest), "Hour not found");
    }),

    delete: protectedProcedure
      .input(idInput("Hour id is required"))
      .mutation(async ({ input, ctx }) => {
        await findOwned(
          (childId) => repository.getById(childId),
          business,
          ctx.user.accountId,
          input.id,
          "Hour not found",
        );

        if (!(await repository.delete(input.id))) {
          throw new NotFoundError("Hour not found");
        }

        return true;
      }),
  });
}
