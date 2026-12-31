import * as v from "valibot";

export const spotStatusOutput = v.object({
  enabled: v.boolean(),
  eligible: v.boolean(),
});

export type SpotStatus = v.InferOutput<typeof spotStatusOutput>;
