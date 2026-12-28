import type { AdsCarouselHour } from "@aqui-suena/api/client/ads";
import { formatTime12h } from "@aqui-suena/api/time-format";
import { groupWeeklyHours } from "@aqui-suena/ui/shared/utils/weekly-hours";

const DISPLAY_DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export function formatSchedule(
  hours: readonly AdsCarouselHour[],
  weekdays: readonly string[],
): string {
  if (hours.length === 0) return "";

  return groupWeeklyHours(hours, DISPLAY_DAYS)
    .map((group) => {
      const days =
        group.start === group.end
          ? (weekdays[group.start] ?? "")
          : `${weekdays[group.start] ?? ""}–${weekdays[group.end] ?? ""}`;

      const time = group.ranges
        .map((range) => `${formatTime12h(range.openMinute)} – ${formatTime12h(range.closeMinute)}`)
        .join(", ");

      return `${days} ${time}`;
    })
    .join(" · ");
}
