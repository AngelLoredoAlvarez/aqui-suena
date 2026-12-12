import { type AdsCarouselHour, formatTime12h } from "@aqui-suena/api/client";
import { groupWeeklyHours } from "@aqui-suena/ui/shared/utils/weekly-hours";

export { formatTime12h };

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
