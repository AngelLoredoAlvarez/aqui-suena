import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { AssistantMetrics } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type { SupportAssistantAvailability } from "@aqui-suena/api/domain/support/answer/support-assistant-availability";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import {
  normalizeSupportLocale,
  type SupportLocale,
} from "@aqui-suena/api/domain/support/answer/support-locale";
import type { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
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

type SupportInput = { message: string; locale: string; image?: SupportImage };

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

function parseSupportInput(value: unknown): SupportInput {
  if (typeof value !== "object" || value === null) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "input is required" });
  }
  const raw = value as { message?: unknown; locale?: unknown; image?: unknown };
  if (typeof raw.message !== "string" || raw.message.trim().length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "message is required" });
  }
  if (raw.message.length > 500) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "message is too long" });
  }

  const image = parseImage(raw.image);

  return {
    message: raw.message.trim(),
    locale: typeof raw.locale === "string" && raw.locale.length > 0 ? raw.locale : "es",
    ...(image === undefined ? {} : { image }),
  };
}

export type SupportAnswerer = Pick<AnswerSupportQuestion, "execute">;
export type SupportImageAnswerer = Pick<AnswerImageQuery, "execute">;
export type SupportReportSubmitter = Pick<SubmitContentReport, "execute">;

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
