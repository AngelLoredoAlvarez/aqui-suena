function clockParts(minute: number): { hour: number; minute: number } {
  const normalized = ((minute % 1440) + 1440) % 1440;

  return { hour: Math.floor(normalized / 60), minute: normalized % 60 };
}

export function formatTime24h(minute: number): string {
  const { hour, minute: mins } = clockParts(minute);

  return `${hour}:${String(mins).padStart(2, "0")}`;
}

export function formatTime12h(minute: number): string {
  const { hour, minute: mins } = clockParts(minute);
  const period = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  return `${hour12}:${String(mins).padStart(2, "0")} ${period}`;
}
