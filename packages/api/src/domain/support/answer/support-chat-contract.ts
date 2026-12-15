import {
  MAX_SUPPORT_SUGGESTION_LABEL_LENGTH,
  MAX_SUPPORT_SUGGESTION_QUERY_LENGTH,
  MAX_SUPPORT_SUGGESTIONS,
  SUPPORT_SUGGESTION_KINDS,
} from "@aqui-suena/api/domain/support/answer/support-suggestions";
import * as v from "valibot";

export const supportLinkSchema = v.object({
  kind: v.picklist(["business", "product", "flyer"]),
  businessId: v.string(),
  productId: v.optional(v.string()),
  flyerId: v.optional(v.string()),
  mediaId: v.optional(v.string()),
  label: v.string(),
  channel: v.picklist(["organic", "highlighted"]),
});

export const supportSuggestionSchema = v.object({
  kind: v.picklist(SUPPORT_SUGGESTION_KINDS),
  label: v.pipe(v.string(), v.minLength(1), v.maxLength(MAX_SUPPORT_SUGGESTION_LABEL_LENGTH)),
  query: v.pipe(v.string(), v.minLength(1), v.maxLength(MAX_SUPPORT_SUGGESTION_QUERY_LENGTH)),
});

export const supportChatInput = v.object({
  message: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(500)),
  locale: v.optional(v.string(), "es"),
  image: v.optional(
    v.object({
      mime: v.picklist(["image/jpeg", "image/png", "image/webp"]),
      data: v.pipe(v.string(), v.minLength(1)),
    }),
  ),
  conversationId: v.optional(v.pipe(v.string(), v.minLength(1), v.maxLength(128))),
  conversationToken: v.optional(v.pipe(v.string(), v.minLength(16), v.maxLength(128))),
});

export const supportChatConversationSchema = v.object({
  id: v.string(),
  token: v.optional(v.string()),
  expiresAt: v.optional(v.string()),
});

export const supportChatOutput = v.object({
  reply: v.string(),
  fallback: v.boolean(),
  links: v.array(supportLinkSchema),
  suggestions: v.optional(
    v.pipe(v.array(supportSuggestionSchema), v.maxLength(MAX_SUPPORT_SUGGESTIONS)),
  ),
  conversation: v.optional(v.nullable(supportChatConversationSchema)),
});

export const supportLinkClickInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  channel: v.picklist(["organic", "highlighted"]),
  mediaId: v.optional(v.pipe(v.string(), v.minLength(1))),
});

export const supportLinkClickOutput = v.object({
  recorded: v.boolean(),
});

export type SupportChatInput = v.InferInput<typeof supportChatInput>;
export type SupportChatResult = v.InferOutput<typeof supportChatOutput>;
export type SupportLinkClickInput = v.InferInput<typeof supportLinkClickInput>;
