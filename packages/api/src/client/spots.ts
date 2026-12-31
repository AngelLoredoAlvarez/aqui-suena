import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import { type SpotStatus, spotStatusOutput } from "@aqui-suena/api/domain/spots/spot-status";
import * as v from "valibot";

export type { SpotStatus };

export async function fetchSpotStatus(baseUrl?: string): Promise<SpotStatus> {
  const base = baseUrl ?? resolveApiBaseUrl();

  return v.parse(spotStatusOutput, await trpcQuery("spots.status", undefined, base));
}
