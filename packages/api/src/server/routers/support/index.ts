import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { AssistantMetrics } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type { SupportAssistantAvailability } from "@aqui-suena/api/domain/support/answer/support-assistant-availability";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import {
  normalizeSupportLocale,
  type SupportLocale,
} from "@aqui-suena/api/domain/support/answer/support-locale";
import type { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import type { GetSupportHistory } from "@aqui-suena/api/domain/support/conversation/get-support-history";
import type { SupportChat } from "@aqui-suena/api/domain/support/conversation/support-chat";
import {
  type SupportHistoryResult,
  supportHistoryInput,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
import { IMAGE_QUERY_REPLIES } from "@aqui-suena/api/domain/support/media/image-query-replies";
import type { AnswerImageQuery } from "@aqui-suena/api/domain/support/media/use-cases/answer-image-query";
import type {
  DescribeMediaImage,
  DescribeMediaImageResult,
} from "@aqui-suena/api/domain/support/media/use-cases/describe-media-image";
import { contentReportInput } from "@aqui-suena/api/domain/support/reports/report-contract";
import type { SubmitContentReport } from "@aqui-suena/api/domain/support/reports/use-cases/submit-content-report";
import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { TRPCError } from "@trpc/server";
import * as v from "valibot";

export interface AiBinding {
  run(
    model: string,
    inputs: { messages: { role: string; content: string }[] },
    options?: { gateway?: { id: string } },
  ): Promise<{ response: string }>;
}

export const MAX_LISTENER_IMAGE_BYTES = 2_000_000;

const LISTENER_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type SupportImage = {
  readonly mime: string;
  readonly data: string;
};

type SupportInput = {
  message: string;
  locale: string;
  image?: SupportImage;
  conversationId?: string;
  conversationToken?: string;
};

const describeImageInput = v.object({
  mediaId: v.pipe(v.string(), v.minLength(1)),
});

const recordLinkClickInput = v.object({
  businessId: v.pipe(v.string(), v.minLength(1)),
  channel: v.picklist(["organic", "highlighted"]),
  mediaId: v.optional(v.pipe(v.string(), v.minLength(1))),
});

function decodeBase64(data: string): Uint8Array {
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    return bytes;
  } catch {
    throw new TRPCError({ code: "BAD_REQUEST", message: "image is invalid" });
  }
}

function parseImage(value: unknown): SupportImage | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "object") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "image is invalid" });
  }

  const image = value as { mime?: unknown; data?: unknown };

  if (
    typeof image.mime !== "string" ||
    !(LISTENER_IMAGE_MIME_TYPES as readonly string[]).includes(image.mime)
  ) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "image type is not supported" });
  }

  if (typeof image.data !== "string" || image.data.length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "image data is required" });
  }

  const bytes = decodeBase64(image.data);

  if (bytes.length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "image is invalid" });
  }

  if (bytes.length > MAX_LISTENER_IMAGE_BYTES) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "image is too large" });
  }

  return { mime: image.mime, data: image.data };
}

function parseConversation(raw: {
  conversationId?: unknown;
  conversationToken?: unknown;
}): Pick<SupportInput, "conversationId" | "conversationToken"> {
  const { conversationId, conversationToken } = raw;

  if (conversationId === undefined && conversationToken === undefined) {
    return {};
  }

  if (
    typeof conversationId !== "string" ||
    conversationId.length === 0 ||
    conversationId.length > 128
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "conversationId is required when a conversationToken is sent",
    });
  }

  if (conversationToken === undefined) {
    return { conversationId };
  }

  if (
    typeof conversationToken !== "string" ||
    conversationToken.length < 16 ||
    conversationToken.length > 128
  ) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "conversationToken is invalid" });
  }

  return { conversationId, conversationToken };
}

function parseSupportInput(value: unknown): SupportInput {
  if (typeof value !== "object" || value === null) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "input is required" });
  }
  const raw = value as {
    message?: unknown;
    locale?: unknown;
    image?: unknown;
    conversationId?: unknown;
    conversationToken?: unknown;
  };
  if (typeof raw.message !== "string" || raw.message.trim().length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "message is required" });
  }
  if (raw.message.length > 500) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "message is too long" });
  }

  const image = parseImage(raw.image);

  const conversation = parseConversation({
    conversationId: raw.conversationId,
    conversationToken: raw.conversationToken,
  });

  return {
    message: raw.message.trim(),
    locale: typeof raw.locale === "string" && raw.locale.length > 0 ? raw.locale : "es",
    ...conversation,
    ...(image === undefined ? {} : { image }),
  };
}

export type SupportAnswerer = Pick<AnswerSupportQuestion, "execute">;
export type SupportImageAnswerer = Pick<AnswerImageQuery, "execute">;
export type SupportReportSubmitter = Pick<SubmitContentReport, "execute">;
export type SupportChatter = Pick<SupportChat, "execute">;
export type SupportHistoryReader = Pick<GetSupportHistory, "execute">;

async function assistantEnabled(
  availability?: Pick<SupportAssistantAvailability, "isEnabled">,
): Promise<boolean> {
  if (availability === undefined) {
    return true;
  }

  try {
    return await availability.isEnabled();
  } catch {
    return true;
  }
}

async function mediaContextEnabled(flags?: Pick<FeatureFlags, "isEnabled">): Promise<boolean> {
  if (flags === undefined) {
    return false;
  }

  try {
    return await flags.isEnabled("mediaContext");
  } catch {
    return false;
  }
}

async function conversationEnabled(flags?: Pick<FeatureFlags, "isEnabled">): Promise<boolean> {
  if (flags === undefined) {
    return false;
  }

  try {
    return await flags.isEnabled("supportConversations");
  } catch {
    return false;
  }
}

function describeImageResponse(result: DescribeMediaImageResult): { caption: string } {
  switch (result.status) {
    case "ready":
      return { caption: result.caption };
    case "not_found":
      throw new TRPCError({ code: "NOT_FOUND", message: "Image not found" });
    case "not_supported":
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Only work and product images can be described",
      });
    case "not_ready":
      throw new TRPCError({ code: "CONFLICT", message: "Image is not ready" });
    case "budget_exhausted":
      throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "AI budget exhausted" });
    case "failed":
      throw new TRPCError({ code: "BAD_GATEWAY", message: "Image description failed" });
  }
}

export function createSupportRouter(
  answer?: SupportAnswerer,
  availability?: Pick<SupportAssistantAvailability, "isEnabled">,
  describeImage?: Pick<DescribeMediaImage, "execute">,
  flags?: Pick<FeatureFlags, "isEnabled">,
  answerImage?: SupportImageAnswerer,
  metrics?: Pick<AssistantMetrics, "record">,
  submitReport?: SupportReportSubmitter,
  chat?: SupportChatter,
  history?: SupportHistoryReader,
) {
  return router({
    status: publicProcedure.query(async () => ({
      enabled: await assistantEnabled(availability),
    })),
    chat: publicProcedure.input(parseSupportInput).mutation(async ({ input, ctx }) => {
      const locale: SupportLocale = normalizeSupportLocale(input.locale);

      if (!(await assistantEnabled(availability))) {
        return { reply: SUPPORT_FALLBACKS.disabled[locale], fallback: true, links: [] };
      }

      if (input.image !== undefined) {
        if (answerImage === undefined || !(await mediaContextEnabled(flags))) {
          return { reply: IMAGE_QUERY_REPLIES.unavailable[locale], fallback: true, links: [] };
        }

        return {
          ...(await answerImage.execute({
            image: { mime: input.image.mime, bytes: decodeBase64(input.image.data) },
            locale,
            ipHash: ctx.clientIpHash,
          })),
          links: [],
        };
      }

      if (chat !== undefined) {
        const actor = {
          ...(ctx.clientIpHash === undefined ? {} : { ipHash: ctx.clientIpHash }),
          ...(ctx.user === null ? {} : { accountId: ctx.user.accountId }),
        };

        const credentials =
          input.conversationId === undefined
            ? {}
            : {
                conversation: {
                  conversationId: input.conversationId,
                  ...(input.conversationToken === undefined
                    ? {}
                    : { conversationToken: input.conversationToken }),
                },
              };

        const result = await chat.execute({
          message: input.message,
          locale,
          ...(Object.keys(actor).length === 0 ? {} : { actor }),
          ...credentials,
        });

        if (result.status === "not_found") {
          throw new TRPCError({ code: "NOT_FOUND", message: "Conversation not found" });
        }

        if (result.status === "limit_reached") {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: "Conversation message limit reached",
          });
        }

        const suggestions = result.answer.suggestions;

        return {
          reply: result.answer.reply,
          fallback: result.answer.fallback,
          links: result.answer.links,
          ...(suggestions === undefined || suggestions.length === 0 ? {} : { suggestions }),
          conversation:
            result.conversation === null
              ? null
              : {
                  id: result.conversation.id,
                  expiresAt: result.conversation.expiresAt.toISOString(),
                  ...(result.conversation.token === undefined
                    ? {}
                    : { token: result.conversation.token }),
                },
        };
      }

      if (answer !== undefined) {
        const actor = {
          ...(ctx.clientIpHash === undefined ? {} : { ipHash: ctx.clientIpHash }),
          ...(ctx.user === null ? {} : { accountId: ctx.user.accountId }),
        };

        return answer.execute({
          message: input.message,
          locale,
          ...(Object.keys(actor).length === 0 ? {} : { actor }),
        });
      }

      return { reply: SUPPORT_FALLBACKS.noAi[locale], fallback: true, links: [] };
    }),
    history: publicProcedure.input(supportHistoryInput).mutation(async ({ input, ctx }) => {
      if (history === undefined || !(await conversationEnabled(flags))) {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "conversation history is not available",
        });
      }

      const result = await history.execute({
        conversation: {
          conversationId: input.conversationId,
          conversationToken: input.conversationToken,
        },
        ...(ctx.user === null ? {} : { actor: { accountId: ctx.user.accountId } }),
        ...(input.limit === undefined ? {} : { limit: input.limit }),
      });

      if (result.status === "not_found") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Conversation not found" });
      }

      return {
        messages: result.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          links: [...message.links],
          createdAt: message.createdAt.toISOString(),
        })),
      } satisfies SupportHistoryResult;
    }),
    reportContent: publicProcedure.input(contentReportInput).mutation(async ({ input, ctx }) => {
      if (submitReport === undefined) {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "reporting is not available",
        });
      }

      const result = await submitReport.execute({
        ...input,
        ...(ctx.clientIpHash === undefined ? {} : { ipHash: ctx.clientIpHash }),
      });

      if (result.status === "target_not_found") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Report target not found" });
      }

      return { recorded: true, id: result.report.id };
    }),
    recordLinkClick: publicProcedure.input(recordLinkClickInput).mutation(async ({ input }) => {
      if (metrics === undefined) {
        return { recorded: false };
      }

      await metrics.record([
        {
          businessId: input.businessId,
          mediaId: input.mediaId ?? null,
          kind: "click",
          channel: input.channel,
        },
      ]);

      return { recorded: true };
    }),
    describeImage: protectedProcedure.input(describeImageInput).mutation(async ({ input, ctx }) => {
      const enabled =
        describeImage !== undefined &&
        (await assistantEnabled(availability)) &&
        (await mediaContextEnabled(flags));

      if (!enabled) {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "image descriptions are not available",
        });
      }

      return describeImageResponse(
        await describeImage.execute({ accountId: ctx.user.accountId, mediaId: input.mediaId }),
      );
    }),
  });
}
