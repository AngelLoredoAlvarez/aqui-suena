export function formatSupportMinute(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  const hour = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  return `${hour12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatSupportClock(value: string): string {
  const match = /^(\d{1,2}):(\d{2})$/u.exec(value);

  if (match === null) {
    return value;
  }

  return formatSupportMinute(Number(match[1]) * 60 + Number(match[2]));
}
