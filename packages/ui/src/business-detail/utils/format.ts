import type {
  BusinessDetailView,
  HourView,
  PhotoView,
  ServiceView,
  WorkEntryView,
} from "@aqui-suena/api/client/catalog";
import { formatTime12h } from "@aqui-suena/api/time-format";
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

export function businessLogo(photos: readonly PhotoView[]): PhotoView | null {
  return (
    photos.find(
      (photo) => photo.kind === "logo" && photo.url !== null && photo.url.trim().length > 0,
    ) ?? null
  );
}

export function businessCover(photos: readonly PhotoView[]): PhotoView | null {
  return (
    photos.find(
      (photo) => photo.kind === "cover" && photo.url !== null && photo.url.trim().length > 0,
    ) ?? null
  );
}

export function businessInitials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0);

  const significant = words.filter((word) => !/^(de|del|la|las|los|el|y)$/iu.test(word));
  const source = significant.length > 0 ? significant : words;

  const initials = source
    .slice(0, 2)
    .map((word) => word[0]?.toLocaleUpperCase("es-MX") ?? "")
    .join("");

  return initials.length > 0 ? initials : "?";
}

export const DETAIL_PHOTO_LIMIT = 3;

export type DetailPhoto = PhotoView & { readonly url: string };

function hasPhotoUrl(photo: PhotoView): photo is DetailPhoto {
  return photo.url !== null && photo.url.trim().length > 0;
}

export function productPhoto(photos: readonly PhotoView[], productId: string): PhotoView | null {
  return (
    photos.find((photo) => photo.productId === productId) ??
    photos.find((photo) => photo.kind === "logo") ??
    photos.find((photo) => photo.kind !== "cover") ??
    null
  );
}

export function productPhotos(
  photos: readonly PhotoView[],
  productId: string,
): readonly DetailPhoto[] {
  const result: DetailPhoto[] = [];

  for (const photo of photos) {
    if (photo.kind !== "product" || photo.productId !== productId || !hasPhotoUrl(photo)) {
      continue;
    }

    result.push(photo);

    if (result.length === DETAIL_PHOTO_LIMIT) break;
  }

  return result;
}

function normalizedTitle(value: string): string {
  return value.trim().toLocaleLowerCase("es-MX");
}

export function servicePhotos(
  photos: readonly PhotoView[],
  workEntries: readonly WorkEntryView[],
  service: Pick<ServiceView, "name">,
): readonly DetailPhoto[] {
  const name = normalizedTitle(service.name);

  const workPhotos = photos.filter((photo): photo is DetailPhoto => {
    return photo.kind === "work" && hasPhotoUrl(photo);
  });

  const workEntry = workEntries.find((entry) => normalizedTitle(entry.title) === name);

  if (workEntry !== undefined) {
    const matching = workPhotos
      .filter((photo) => photo.workEntryId === workEntry.id)
      .slice(0, DETAIL_PHOTO_LIMIT);

    if (matching.length > 0) {
      return matching;
    }
  }

  const first = workPhotos[0];

  return first === undefined ? [] : [first];
}

export function servicePhoto(
  photos: readonly PhotoView[],
  workEntries: readonly WorkEntryView[],
  service: Pick<ServiceView, "name">,
): PhotoView | null {
  return servicePhotos(photos, workEntries, service)[0] ?? null;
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
