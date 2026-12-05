import type { ReportContentTarget } from "@aqui-suena/ui/report-content/components/report-content-screen";

export function reportContentRoute(target: ReportContentTarget): string {
  return `/report?targetType=${encodeURIComponent(target.targetType)}&targetId=${encodeURIComponent(target.targetId)}`;
}
