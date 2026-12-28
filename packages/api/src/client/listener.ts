import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import type { ListenerStatus } from "@aqui-suena/api/domain/radio/listener";
import { listenerStatusInput, listenerStatusOutput } from "@aqui-suena/api/domain/radio/listener";
import * as v from "valibot";

export type { ListenerStatus };
export { listenerStatusInput, listenerStatusOutput };

// Client-safe fetcher for TanStack Query: calls the tRPC endpoint over HTTP and
// validates the response with the shared schema, with no @trpc/server import
// anywhere in this module graph (see client.test.ts guard).
export async function getListenerStatus(
  stationId: string,
  baseUrl?: string,
): Promise<ListenerStatus> {
  const { stationId: validId } = v.parse(listenerStatusInput, { stationId });
  const base = baseUrl ?? resolveApiBaseUrl();

  return v.parse(
    listenerStatusOutput,
    await trpcQuery("listener.getStatus", { stationId: validId }, base),
  );
}
