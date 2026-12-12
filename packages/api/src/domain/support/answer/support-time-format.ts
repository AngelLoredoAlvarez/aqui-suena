import { formatTime12h } from "@aqui-suena/api/domain/directory/contracts/listing";

export function formatSupportClock(value: string): string {
  const match = /^(\d{1,2}):(\d{2})$/u.exec(value);

  if (match === null) {
    return value;
  }

  return formatTime12h(Number(match[1]) * 60 + Number(match[2]));
}
