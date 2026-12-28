import { resolveApiBaseUrl, trpcMutation } from "@aqui-suena/api/client/core";
import type { ContentReportInput } from "@aqui-suena/api/domain/support/reports/report-contract";
import {
  contentReportInput,
  contentReportOutput,
} from "@aqui-suena/api/domain/support/reports/report-contract";
import * as v from "valibot";

export type { ContentReportInput };

export async function submitContentReport(
  input: ContentReportInput,
  baseUrl?: string,
): Promise<{ recorded: boolean; id: string }> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(contentReportInput, input);

  return v.parse(contentReportOutput, await trpcMutation("support.reportContent", parsed, base));
}
