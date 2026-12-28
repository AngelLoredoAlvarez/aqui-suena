import { resolveApiBaseUrl, trpcMutation } from "@aqui-suena/api/client/core";
import type {
  SupportChatInput,
  SupportChatResult,
  SupportLinkClickInput,
} from "@aqui-suena/api/domain/support/answer/support-chat-contract";
import {
  supportChatInput,
  supportChatOutput,
  supportLinkClickInput,
  supportLinkClickOutput,
} from "@aqui-suena/api/domain/support/answer/support-chat-contract";
import type { SupportSuggestion } from "@aqui-suena/api/domain/support/answer/support-suggestions";
import type {
  SupportHistoryInput,
  SupportHistoryResult,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
import {
  supportHistoryInput,
  supportHistoryOutput,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
import * as v from "valibot";

export type {
  SupportChatResult,
  SupportHistoryInput,
  SupportHistoryResult,
  SupportLinkClickInput,
  SupportSuggestion,
};

export async function sendSupportChat(
  input: SupportChatInput,
  baseUrl?: string,
): Promise<SupportChatResult> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(supportChatInput, input);

  return v.parse(supportChatOutput, await trpcMutation("support.chat", parsed, base));
}

export async function recordSupportLinkClick(
  input: SupportLinkClickInput,
  baseUrl?: string,
): Promise<{ recorded: boolean }> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(supportLinkClickInput, input);

  return v.parse(
    supportLinkClickOutput,
    await trpcMutation("support.recordLinkClick", parsed, base),
  );
}

export async function fetchSupportHistory(
  input: SupportHistoryInput,
  baseUrl?: string,
): Promise<SupportHistoryResult> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(supportHistoryInput, input);

  return v.parse(supportHistoryOutput, await trpcMutation("support.history", parsed, base));
}
