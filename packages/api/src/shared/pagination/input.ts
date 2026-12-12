import { decodeCursor } from "@aqui-suena/api/shared/pagination/cursor";
import { PAGE_LIMIT_DEFAULT } from "@aqui-suena/api/shared/pagination/page";
import * as v from "valibot";

export const paginationLimitSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(1),
  v.maxValue(100),
);

export const offsetPageEntries = {
  limit: v.optional(paginationLimitSchema, PAGE_LIMIT_DEFAULT),
  offset: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0)), 0),
} as const;

export const offsetInputSchema = v.object(offsetPageEntries);

export const cursorInputSchema = v.object({
  limit: v.optional(paginationLimitSchema, PAGE_LIMIT_DEFAULT),
  cursor: v.optional(
    v.pipe(
      v.string(),
      v.check((value) => decodeCursor(value) !== null, "invalid cursor"),
    ),
  ),
});
