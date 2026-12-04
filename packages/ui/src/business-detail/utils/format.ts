import type { BusinessDetailView, HourView, PhotoView } from "@aqui-suena/api/client";

export {
  callUrl,
  mapsUrl,
  whatsappUrl,
} from "@aqui-suena/ui/shared/utils/contact-links";

export function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatMinute(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  const hour = Math.floor(normalized / 60);
  const mins = normalized % 60;

  return `${hour}:${String(mins).padStart(2, "0")}`;
}

const DISPLAY_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function hourLines(hours: readonly HourView[], weekdays: readonly string[]): string[] {
  const byDay = new Map(hours.map((hour) => [hour.day, hour]));
  const ordered = DISPLAY_DAYS.flatMap((day, position) => {
    const hour = byDay.get(day);

    return hour === undefined ? [] : [{ hour, position }];
  });

  const lines: string[] = [];

  for (let index = 0; index < ordered.length; index += 1) {
    const start = ordered[index];

    if (start === undefined) {
      continue;
    }

    let end = start;

    while (index + 1 < ordered.length) {
      const next = ordered[index + 1];

      if (
        next === undefined ||
        next.position !== end.position + 1 ||
        next.hour.openMinute !== start.hour.openMinute ||
        next.hour.closeMinute !== start.hour.closeMinute
      ) {
        break;
      }

      end = next;
      index += 1;
    }

    const first = weekdays[start.hour.day] ?? String(start.hour.day);
    const last = weekdays[end.hour.day] ?? String(end.hour.day);
    const days = start.hour.day === end.hour.day ? first : `${first} - ${last}`;
    const time = `${formatMinute(start.hour.openMinute)} – ${formatMinute(start.hour.closeMinute)}`;

    lines.push(`${days} ${time}`);
  }

  return lines;
}

export function businessPhoto(photos: readonly PhotoView[]): PhotoView | null {
  return photos.find((photo) => photo.kind === "logo") ?? photos[0] ?? null;
}

export function productPhoto(photos: readonly PhotoView[], productId: string): PhotoView | null {
  return (
    photos.find((photo) => photo.productId === productId) ??
    photos.find((photo) => photo.kind === "logo") ??
    photos[0] ??
    null
  );
}

export function whatsappActionLabel(
  category: BusinessDetailView["category"],
  labels: { order: string; ask: string; book: string },
): string {
  if (category === "health" || category === "dentist") {
    return labels.book;
  }

  if (category === "auto-parts") {
    return labels.ask;
  }

  return labels.order;
}
