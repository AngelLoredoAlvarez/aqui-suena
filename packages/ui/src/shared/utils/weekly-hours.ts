export type WeeklyHourRange = {
  readonly day: number;
  readonly openMinute: number;
  readonly closeMinute: number;
};

export type WeeklyHourGroup = {
  readonly start: number;
  readonly end: number;
  readonly ranges: readonly { readonly openMinute: number; readonly closeMinute: number }[];
};

type MinuteRange = { openMinute: number; closeMinute: number };

function sortRanges(ranges: MinuteRange[]): MinuteRange[] {
  return ranges.sort(
    (left, right) => left.openMinute - right.openMinute || left.closeMinute - right.closeMinute,
  );
}

function sameRanges(left: readonly MinuteRange[], right: readonly MinuteRange[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return left.every(
    (range, index) =>
      range.openMinute === right[index]?.openMinute &&
      range.closeMinute === right[index]?.closeMinute,
  );
}

export function groupWeeklyHours(
  hours: readonly WeeklyHourRange[],
  order: readonly number[],
): WeeklyHourGroup[] {
  const byDay = new Map<number, MinuteRange[]>();

  for (const hour of hours) {
    const ranges = byDay.get(hour.day) ?? [];

    ranges.push({ openMinute: hour.openMinute, closeMinute: hour.closeMinute });
    byDay.set(hour.day, ranges);
  }

  for (const ranges of byDay.values()) {
    sortRanges(ranges);
  }

  const groups: WeeklyHourGroup[] = [];
  let previousPosition: number | null = null;

  for (let position = 0; position < order.length; position += 1) {
    const day = order[position];
    const ranges = day === undefined ? undefined : byDay.get(day);

    if (ranges === undefined) {
      previousPosition = null;

      continue;
    }

    const last = groups.at(-1);

    if (
      last !== undefined &&
      previousPosition === position - 1 &&
      sameRanges(last.ranges, ranges)
    ) {
      groups[groups.length - 1] = { ...last, end: day ?? last.end };
    } else {
      groups.push({ start: day ?? 0, end: day ?? 0, ranges });
    }

    previousPosition = position;
  }

  return groups;
}
