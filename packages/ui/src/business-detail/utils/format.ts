import {
  type BusinessDetailView,
  formatTime12h,
  type HourView,
  type PhotoView,
  type ServiceView,
  type WorkEntryView,
} from "@aqui-suena/api/client";
import { groupWeeklyHours } from "@aqui-suena/ui/shared/utils/weekly-hours";

export function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const DISPLAY_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function hourLines(hours: readonly HourView[], weekdays: readonly string[]): string[] {
  return groupWeeklyHours(hours, DISPLAY_DAYS).map((group) => {
    const first = weekdays[group.start] ?? String(group.start);
    const last = weekdays[group.end] ?? String(group.end);

    const days = group.start === group.end ? first : `${first} - ${last}`;

    const time = group.ranges
      .map((range) => `${formatTime12h(range.openMinute)} – ${formatTime12h(range.closeMinute)}`)
      .join(", ");

    return `${days} ${time}`;
  });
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

function normalizedTitle(value: string): string {
  return value.trim().toLocaleLowerCase("es-MX");
}

export function servicePhoto(
  photos: readonly PhotoView[],
  workEntries: readonly WorkEntryView[],
  service: Pick<ServiceView, "name">,
): PhotoView | null {
  const name = normalizedTitle(service.name);
  const workEntry = workEntries.find((entry) => normalizedTitle(entry.title) === name);
  const workPhotos = photos.filter((photo) => photo.kind === "work" && photo.url !== null);

  if (workEntry !== undefined) {
    const matched = workPhotos.find((photo) => photo.workEntryId === workEntry.id);

    if (matched !== undefined) {
      return matched;
    }
  }

  return workPhotos[0] ?? null;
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
