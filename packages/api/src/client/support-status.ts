import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import type { SupportStatus } from "@aqui-suena/api/domain/support/answer/support-status";
import { supportStatusOutput } from "@aqui-suena/api/domain/support/answer/support-status";
import * as v from "valibot";

export type { SupportStatus };

export async function fetchSupportStatus(baseUrl?: string): Promise<SupportStatus> {
  const base = baseUrl ?? resolveApiBaseUrl();

  return v.parse(supportStatusOutput, await trpcQuery("support.status", undefined, base));
}
