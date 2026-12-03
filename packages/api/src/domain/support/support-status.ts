import * as v from "valibot";

export const supportStatusOutput = v.object({
  enabled: v.boolean(),
});

export type SupportStatus = v.InferOutput<typeof supportStatusOutput>;
