import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import * as v from "valibot";

export type MyBusiness = {
  readonly id: string;
  readonly name: string;
  readonly category: string;
};

const myBusinessSchema = v.object({
  id: v.string(),
  name: v.string(),
  category: v.string(),
});

const myBusinessesPageSchema = v.object({
  items: v.array(myBusinessSchema),
  limit: v.number(),
  offset: v.number(),
  nextOffset: v.nullable(v.number()),
});

export async function fetchMyBusinesses(baseUrl?: string): Promise<MyBusiness[]> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const page = v.parse(
    myBusinessesPageSchema,
    await trpcQuery("businesses.listMine", { limit: 50, offset: 0 }, base),
  );

  return page.items;
}
