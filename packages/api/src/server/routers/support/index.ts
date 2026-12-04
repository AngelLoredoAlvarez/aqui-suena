import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { SupportAssistantAvailability } from "@aqui-suena/api/domain/support/support-assistant-availability";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/support-fallbacks";
import {
  normalizeSupportLocale,
  type SupportLocale,
} from "@aqui-suena/api/domain/support/support-locale";
import type { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/use-cases/answer-support-question";
import type {
  DescribeMediaImage,
  DescribeMediaImageResult,
} from "@aqui-suena/api/domain/support/use-cases/describe-media-image";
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

type SupportInput = { message: string; locale: string };

const describeImageInput = v.object({
  mediaId: v.pipe(v.string(), v.minLength(1)),
});

function parseSupportInput(value: unknown): SupportInput {
  if (typeof value !== "object" || value === null) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "input is required" });
  }
  const v = value as { message?: unknown; locale?: unknown };
  if (typeof v.message !== "string" || v.message.trim().length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "message is required" });
  }
  if (v.message.length > 500) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "message is too long" });
  }

  return {
    message: v.message.trim(),
    locale: typeof v.locale === "string" && v.locale.length > 0 ? v.locale : "es",
  };
}

export type SupportAnswerer = Pick<AnswerSupportQuestion, "execute">;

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
) {
  return router({
    status: publicProcedure.query(async () => ({
      enabled: await assistantEnabled(availability),
    })),
    chat: publicProcedure.input(parseSupportInput).mutation(async ({ input }) => {
      const locale: SupportLocale = normalizeSupportLocale(input.locale);

      if (!(await assistantEnabled(availability))) {
        return { reply: SUPPORT_FALLBACKS.disabled[locale], fallback: true };
      }

      if (answer !== undefined) {
        return answer.execute({ message: input.message, locale });
      }

      return { reply: SUPPORT_FALLBACKS.noAi[locale], fallback: true };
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
