const CHAT_VARIANTS: Readonly<Record<string, string>> = {
  bende: "vende",
  benden: "venden",
  bendes: "vendes",
  bendo: "vendo",
  k: "que",
  ke: "que",
  pa: "para",
  q: "que",
  toy: "estoy",
  xq: "porque",
};

const NAME_IGNORED = new Set([
  "a",
  "al",
  "algo",
  "algun",
  "alguna",
  "algunos",
  "algunas",
  "an",
  "and",
  "are",
  "address",
  "email",
  "exist",
  "exists",
  "location",
  "phone",
  "at",
  "buscar",
  "busco",
  "catalogo",
  "como",
  "con",
  "conocen",
  "conoces",
  "contacto",
  "correo",
  "cost",
  "cuesta",
  "cuestan",
  "dame",
  "datos",
  "de",
  "dedica",
  "del",
  "dime",
  "do",
  "does",
  "donde",
  "el",
  "ella",
  "en",
  "encontrar",
  "es",
  "esa",
  "ese",
  "eso",
  "esta",
  "este",
  "esto",
  "existe",
  "existen",
  "for",
  "from",
  "hay",
  "info",
  "informacion",
  "information",
  "is",
  "la",
  "las",
  "le",
  "les",
  "llego",
  "lo",
  "los",
  "mas",
  "me",
  "menu",
  "mi",
  "mis",
  "muestra",
  "muestrame",
  "negocio",
  "negocios",
  "nos",
  "o",
  "of",
  "on",
  "or",
  "para",
  "pero",
  "por",
  "precio",
  "precios",
  "price",
  "prices",
  "producto",
  "productos",
  "product",
  "products",
  "que",
  "queda",
  "quedan",
  "queria",
  "quiero",
  "saber",
  "se",
  "sell",
  "sells",
  "servicio",
  "servicios",
  "service",
  "services",
  "sin",
  "sobre",
  "son",
  "su",
  "sus",
  "te",
  "telefono",
  "the",
  "tienda",
  "tiene",
  "tienen",
  "tienes",
  "to",
  "tu",
  "tus",
  "ubicacion",
  "un",
  "una",
  "unas",
  "unos",
  "venda",
  "vendan",
  "vende",
  "venden",
  "vendes",
  "vendo",
  "what",
  "whatsapp",
  "where",
  "which",
  "who",
  "with",
  "y",
  "ya",
  "you",
  "your",
]);

export const BUSINESS_NAME_MATCH_THRESHOLD = 0.7;

export function foldForMatch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function termVariants(term: string): string[] {
  const variants = new Set<string>([term]);

  if (term.length > 3 && term.endsWith("s")) {
    variants.add(term.slice(0, -1));
  }

  if (term.length > 4 && term.endsWith("es")) {
    variants.add(term.slice(0, -2));
  }

  return [...variants];
}

export function normalizeSupportText(value: string): string {
  return foldForMatch(value)
    .split(" ")
    .map((token) => CHAT_VARIANTS[token] ?? token)
    .join(" ");
}

function nameText(value: string): string {
  return value.replace(/['\u2019]/gu, "");
}

function nameTokens(value: string): string[] {
  return normalizeSupportText(nameText(value))
    .split(" ")
    .filter((token) => token.length > 0 && !NAME_IGNORED.has(token));
}

export function editDistance(left: string, right: string, limit: number): number {
  if (Math.abs(left.length - right.length) > limit) {
    return limit + 1;
  }

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let rowMinimum = row;

    for (let column = 1; column <= right.length; column += 1) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      const up = previous[column] ?? limit + 1;
      const leftCell = current[column - 1] ?? limit + 1;
      const diagonal = previous[column - 1] ?? limit + 1;

      current[column] = Math.min(up + 1, leftCell + 1, diagonal + cost);
      rowMinimum = Math.min(rowMinimum, current[column] ?? limit + 1);
    }

    if (rowMinimum > limit) {
      return limit + 1;
    }

    previous = current;
  }

  const distance = previous[right.length] ?? limit + 1;

  return distance > limit ? limit + 1 : distance;
}

export function phoneticToken(token: string): string {
  return token
    .replaceAll("qu", "k")
    .replaceAll("c", "k")
    .replaceAll("q", "k")
    .replaceAll("z", "s")
    .replaceAll("b", "v");
}

function fuzzyTokenMatch(query: string, candidate: string): boolean {
  if (query === candidate || phoneticToken(query) === phoneticToken(candidate)) {
    return true;
  }

  if (query.length < 3 || candidate.length < 3) {
    return false;
  }

  const limit = Math.max(query.length, candidate.length) <= 5 ? 1 : 2;

  return editDistance(query, candidate, limit) <= limit;
}

function coversName(
  query: readonly string[],
  candidates: readonly string[],
  index: number,
  used: Set<number>,
): boolean {
  if (index === query.length) {
    return true;
  }

  for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
    if (used.has(candidateIndex)) {
      continue;
    }

    if (!fuzzyTokenMatch(query[index] ?? "", candidates[candidateIndex] ?? "")) {
      continue;
    }

    used.add(candidateIndex);

    if (coversName(query, candidates, index + 1, used)) {
      return true;
    }

    used.delete(candidateIndex);
  }

  return false;
}

export function businessNameScore(message: string, businessName: string): number {
  const query = nameTokens(message);
  const candidates = nameTokens(businessName);

  if (query.length === 0 || candidates.length === 0) {
    return 0;
  }

  const exact = ` ${foldForMatch(nameText(message))} `.includes(
    ` ${foldForMatch(nameText(businessName))} `,
  );

  if (exact) {
    return 0.9 + 0.1 * Math.min(1, candidates.length / query.length);
  }

  if (query.length < 2) {
    return 0;
  }

  if (!coversName(query, candidates, 0, new Set<number>())) {
    return 0;
  }

  return 0.5 + 0.5 * (query.length / candidates.length);
}
