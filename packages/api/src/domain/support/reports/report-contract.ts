import * as v from "valibot";

export const contentReportInput = v.object({
  targetType: v.picklist(["business", "media", "spot"]),
  targetId: v.pipe(v.string(), v.minLength(1)),
  reason: v.picklist(["illegal", "unauthorized", "sexual_violence", "impersonation", "other"]),
  details: v.optional(v.pipe(v.string(), v.maxLength(1000))),
});

export const contentReportOutput = v.object({
  recorded: v.boolean(),
  id: v.string(),
});

export type ContentReportInput = v.InferInput<typeof contentReportInput>;
export type ContentReportResult = v.InferOutput<typeof contentReportOutput>;
