import type { SupportAssistantAvailability } from "@aqui-suena/api/domain/support/support-assistant-availability";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/support-fallbacks";
import {
  normalizeSupportLocale,
  type SupportLocale,
} from "@aqui-suena/api/domain/support/support-locale";
import type { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/use-cases/answer-support-question";
import { publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import { TRPCError } from "@trpc/server";

export interface AiBinding {
  run(
    model: string,
    inputs: { messages: { role: string; content: string }[] },
    options?: { gateway?: { id: string } },
  ): Promise<{ response: string }>;
}

type SupportInput = { message: string; locale: string };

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

export function createSupportRouter(
  answer?: SupportAnswerer,
  availability?: Pick<SupportAssistantAvailability, "isEnabled">,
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
  });
}
