import { supportLinkSchema } from "@aqui-suena/api/domain/support/answer/support-chat-contract";
import * as v from "valibot";

export const supportHistoryInput = v.object({
  conversationId: v.pipe(v.string(), v.minLength(1), v.maxLength(128)),
  conversationToken: v.pipe(v.string(), v.minLength(16), v.maxLength(128)),
  limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(50))),
});

export const supportHistoryMessageSchema = v.object({
  id: v.string(),
  role: v.picklist(["user", "assistant"]),
  content: v.string(),
  links: v.array(supportLinkSchema),
  createdAt: v.string(),
});

export const supportHistoryOutput = v.object({
  messages: v.array(supportHistoryMessageSchema),
});

export type SupportHistoryInput = v.InferInput<typeof supportHistoryInput>;
export type SupportHistoryResult = v.InferOutput<typeof supportHistoryOutput>;
