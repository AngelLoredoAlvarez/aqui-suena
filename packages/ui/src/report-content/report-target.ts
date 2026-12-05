import type { ReportContentTarget } from "@aqui-suena/ui/report-content/components/report-content-screen";

const TARGET_TYPES = ["business", "media", "spot"] as const;

type Param = string | string[] | undefined | null;

function first(value: Param): string {
  const candidate = Array.isArray(value) ? value[0] : value;

  return candidate ?? "";
}

export function parseReportTarget(
  targetTypeValue: Param,
  targetIdValue: Param,
): ReportContentTarget | null {
  const targetType = first(targetTypeValue);
  const targetId = first(targetIdValue);

  if (targetId.length === 0 || !(TARGET_TYPES as readonly string[]).includes(targetType)) {
    return null;
  }

  return { targetType: targetType as (typeof TARGET_TYPES)[number], targetId };
}
