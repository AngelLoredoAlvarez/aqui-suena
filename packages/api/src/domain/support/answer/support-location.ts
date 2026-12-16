import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { isDirectoryOrHoursQuestion } from "@aqui-suena/api/domain/support/answer/support-directory-intent";

export type SupportLocationExtraction = {
  readonly location: string;
  readonly remainingText: string;
};

const PREPOSITIONS = new Set(["en", "de", "del"]);
const ARTICLES = new Set(["el", "la", "los", "las"]);
const LOCATION_CUES = new Set(["ciudad", "municipio", "pueblo", "localidad"]);

const LOCATION_BREAK_WORDS = new Set([
  "y",
  "e",
  "o",
  "u",
  "con",
  "que",
  "para",
  "por",
  "pero",
  "si",
  "donde",
  "cuando",
  "como",
  "en",
  "de",
  "del",
  "abierto",
  "abierta",
  "abiertos",
  "abiertas",
  "abren",
  "abre",
  "cerrado",
  "cerrada",
  "cerrados",
  "cerradas",
  "cierra",
  "cierran",
  "horario",
  "horarios",
  "hora",
  "horas",
  "vende",
  "venden",
  "venda",
  "vendan",
  "vendes",
  "vendo",
  "tiene",
  "tienen",
  "tienes",
  "hay",
  "busco",
  "buscando",
  "buscar",
  "quiero",
  "quisiera",
  "necesito",
  "manda",
  "mandan",
  "mandar",
  "envia",
  "envian",
  "enviar",
  "entrega",
  "entregas",
  "domicilio",
  "delivery",
  "ahora",
  "ahorita",
  "orita",
  "hoy",
  "manana",
  "tarde",
  "noche",
  "madrugada",
  "domingo",
  "domingos",
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
  "sabados",
]);

const KNOWN_LOCATIONS: readonly {
  readonly canonical: string;
  readonly aliases: readonly string[];
}[] = [
  {
    canonical: "rioverde",
    aliases: ["rioverde", "rio verde"],
  },
];

const NON_LOCATION_AFTER_EN = new Set([
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "unos",
  "unas",
  "mi",
  "mis",
  "tu",
  "tus",
  "su",
  "sus",
  "manana",
  "tarde",
  "noche",
  "madrugada",
  "efectivo",
  "linea",
  "total",
  "promedio",
  "general",
  "casa",
  "salsa",
  "mole",
  "espanol",
  "ingles",
]);

type TokenSpan = {
  readonly start: number;
  readonly end: number;
  readonly locationTokens: readonly string[];
};

function collectPlaceEnd(tokens: readonly string[], start: number): number {
  let end = start;

  while (end < tokens.length && end - start < 3) {
    const token = tokens[end];

    if (token === undefined || LOCATION_BREAK_WORDS.has(token)) break;

    end += 1;
  }

  return end;
}

function findExplicitLocation(tokens: readonly string[]): TokenSpan | null {
  let found: TokenSpan | null = null;

  for (let index = 0; index < tokens.length; index += 1) {
    const cue = tokens[index];

    if (cue === undefined || !LOCATION_CUES.has(cue)) continue;

    let start = index;

    if (
      index >= 2 &&
      ARTICLES.has(tokens[index - 1] ?? "") &&
      PREPOSITIONS.has(tokens[index - 2] ?? "")
    ) {
      start = index - 2;
    } else if (index >= 1 && PREPOSITIONS.has(tokens[index - 1] ?? "")) {
      start = index - 1;
    }

    const hasDe = tokens[index + 1] === "de";
    const placeStart = index + 1 + (hasDe ? 1 : 0);
    const end = collectPlaceEnd(tokens, placeStart);

    if (end === placeStart) continue;

    const placeTokens = tokens.slice(placeStart, end);
    const locationTokens = cue === "ciudad" && !hasDe ? [cue, ...placeTokens] : placeTokens;

    found = { start, end, locationTokens };
    index = end - 1;
  }

  return found;
}

function findKnownLocation(tokens: readonly string[]): TokenSpan | null {
  for (const location of KNOWN_LOCATIONS) {
    for (const alias of location.aliases) {
      const aliasTokens = alias.split(" ");

      for (let index = 0; index <= tokens.length - aliasTokens.length; index += 1) {
        const matches = aliasTokens.every((token, offset) => tokens[index + offset] === token);

        if (!matches) continue;

        let start = index;

        if (
          index >= 2 &&
          ARTICLES.has(tokens[index - 1] ?? "") &&
          PREPOSITIONS.has(tokens[index - 2] ?? "")
        ) {
          start = index - 2;
        } else if (index >= 1 && PREPOSITIONS.has(tokens[index - 1] ?? "")) {
          start = index - 1;
        }

        return {
          start,
          end: index + aliasTokens.length,
          locationTokens: [location.canonical],
        };
      }
    }
  }

  return null;
}

function findGenericLocation(tokens: readonly string[]): TokenSpan | null {
  let found: TokenSpan | null = null;

  for (let index = 0; index < tokens.length - 1; index += 1) {
    if (tokens[index] !== "en") continue;

    const placeStart = index + 1;
    const first = tokens[placeStart];

    if (first === undefined || NON_LOCATION_AFTER_EN.has(first) || LOCATION_CUES.has(first)) {
      continue;
    }

    const end = collectPlaceEnd(tokens, placeStart);

    if (end === placeStart) continue;

    found = { start: index, end, locationTokens: tokens.slice(placeStart, end) };
    index = end - 1;
  }

  return found;
}

function canonicalLocation(value: string): string {
  return foldForMatch(value)
    .split(" ")
    .map((token) => (token === "cd" ? "ciudad" : token))
    .join(" ");
}

function squashLocation(value: string): string {
  return value.replace(/\s+/g, "");
}

export function extractSupportLocation(message: string): SupportLocationExtraction | null {
  const normalized = foldForMatch(message);

  if (normalized.length === 0) return null;

  const tokens = normalized.split(" ").filter((token) => token.length > 0);

  const explicit = findExplicitLocation(tokens);

  const known = explicit === null ? findKnownLocation(tokens) : null;

  const generic =
    explicit === null && known === null && isDirectoryOrHoursQuestion(message)
      ? findGenericLocation(tokens)
      : null;

  const match = explicit ?? known ?? generic;

  if (match === null) return null;

  const location = match.locationTokens.join(" ").trim();

  if (location.length === 0) return null;

  const remainingText = tokens
    .filter((_, index) => index < match.start || index >= match.end)
    .join(" ")
    .trim();

  return { location, remainingText };
}

export function matchedSupportLocation(address: string | null, location: string): string | null {
  if (address === null) return null;

  const target = canonicalLocation(location);

  if (target.length === 0) return null;

  const parts = address
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  if (parts.length === 0) return null;

  const candidates = parts.length > 1 ? parts.slice(1) : parts;
  const targetSquashed = squashLocation(target);

  for (const part of candidates) {
    const canonical = canonicalLocation(part);

    if (canonical === target || squashLocation(canonical) === targetSquashed) {
      return part;
    }
  }

  return null;
}

export function matchesSupportLocation(address: string | null, location: string): boolean {
  return matchedSupportLocation(address, location) !== null;
}
