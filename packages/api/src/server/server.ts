import { type AppOptions, createApp } from "@aqui-suena/api/server/http/app";
import { createAdaptorServer, type ServerType } from "@hono/node-server";

export type ApiServerOptions = AppOptions;

// Hono runs on Web Standards; tests adapt it to node:http so they can exercise
// the full request/response lifecycle over a real socket.
export function createApiServer(options: ApiServerOptions): ServerType {
  return createAdaptorServer(createApp(options));
}
