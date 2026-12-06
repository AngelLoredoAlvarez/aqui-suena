const DIRECTORY_OR_HOURS_PATTERNS: readonly RegExp[] = [
  /\b(abiert[oa]s?|abren|abre)\b/u,
  /\b(cerrad[oa]s?|cierran|cierra)\b/u,
  /\bhorarios?\b/u,
  /\ba que hora\b/u,
  /\bopen now\b/u,
  /\bopening hours?\b/u,
  /\bwhat time\b/u,
  /\bis it open\b/u,
  /\bwho(?:'s| is) open\b/u,
];

const APP_CONTEXT =
  /\b(app|aplicacion|soporte|support|cuenta|account|suscripcion|subscription|plan|planes|factura|invoice|pago|payment|billing)\b/u;

const BUSINESS_CONTEXT =
  /\b(negocio|negocios|comercio|comercios|tienda|local|restaurante|taqueria|pizzeria|ferreteria|dentista|medico|abogado|plomero|electricista|mecanico|veterinaria|panaderia|floreria|papeleria|lavanderia|taller|barberia|salon|business|businesses|restaurant|store|shop|dentist|doctor|lawyer|plumber|mechanic|bakery|laundry)\b/u;

const DAY_PATTERNS: readonly { readonly day: number; readonly pattern: RegExp }[] = [
  { day: 0, pattern: /\bdomingos?\b/u },
  { day: 1, pattern: /\blunes\b/u },
  { day: 2, pattern: /\bmartes\b/u },
  { day: 3, pattern: /\bmiercoles\b/u },
  { day: 4, pattern: /\bjueves\b/u },
  { day: 5, pattern: /\bviernes\b/u },
  { day: 6, pattern: /\bsabados?\b/u },
  { day: 0, pattern: /\bsundays?\b/u },
  { day: 1, pattern: /\bmondays?\b/u },
  { day: 2, pattern: /\btuesdays?\b/u },
  { day: 3, pattern: /\bwednesdays?\b/u },
  { day: 4, pattern: /\bthursdays?\b/u },
  { day: 5, pattern: /\bfridays?\b/u },
  { day: 6, pattern: /\bsaturdays?\b/u },
];

const RELATIVE_DAY_PATTERNS: readonly {
  readonly offsetDays: number;
  readonly pattern: RegExp;
}[] = [
  { offsetDays: 2, pattern: /\bpasado\s+manana\b/u },
  { offsetDays: 0, pattern: /\b(en|de|por)\s+la\s+manana\b|\besta\s+manana\b/u },
  { offsetDays: 1, pattern: /\bmanana\b|\btomorrow\b/u },
  { offsetDays: 0, pattern: /\bhoy\b|\btoday\b/u },
];

export const DEFAULT_SUPPORT_TIME_ZONE = "America/Mexico_City";

function localWeekday(now: Date, timeZone: string, offsetDays: number): number {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const value = (type: string): number =>
      Number(parts.find((part) => part.type === type)?.value ?? "0");
    const date = new Date(Date.UTC(value("year"), value("month") - 1, value("day") + offsetDays));

    return date.getUTCDay();
  } catch {
    const date = new Date(now.getTime());

    date.setUTCDate(date.getUTCDate() + offsetDays);

    return date.getUTCDay();
  }
}

function fold(message: string): string {
  return message
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function requestedDirectoryDay(
  message: string,
  now: Date = new Date(),
  timeZone: string = DEFAULT_SUPPORT_TIME_ZONE,
): number | null {
  const text = fold(message);

  for (const { day, pattern } of DAY_PATTERNS) {
    if (pattern.test(text)) return day;
  }

  for (const { offsetDays, pattern } of RELATIVE_DAY_PATTERNS) {
    if (pattern.test(text)) return localWeekday(now, timeZone, offsetDays);
  }

  return null;
}

export function isDirectoryOrHoursQuestion(message: string): boolean {
  const text = fold(message);

  if (APP_CONTEXT.test(text) && !BUSINESS_CONTEXT.test(text)) {
    return false;
  }

  return DIRECTORY_OR_HOURS_PATTERNS.some((pattern) => pattern.test(text));
}
