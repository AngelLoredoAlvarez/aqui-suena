import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";

const CHAT_VARIANTS: Readonly<Record<string, string>> = {
  ...SUPPORT_LANGUAGE_RESOURCES.en.chatVariants,
  ...SUPPORT_LANGUAGE_RESOURCES.es.chatVariants,
};

const NAME_IGNORED = new Set([
  ...SUPPORT_LANGUAGE_RESOURCES.es.nameIgnored,
  ...SUPPORT_LANGUAGE_RESOURCES.en.nameIgnored,
]);

export const BUSINESS_NAME_MATCH_THRESHOLD = 0.7;

export function foldForTokenization(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function foldForMatch(value: string): string {
  return foldForTokenization(value)
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function tokenizeForMatch(value: string): string[] {
  return foldForMatch(value).match(/[a-z0-9]+/gu) ?? [];
}

export function termVariants(term: string): string[] {
  const variants = new Set<string>([term]);

  if (term.length > 3 && term.endsWith("s")) {
    variants.add(term.slice(0, -1));
  }

  if (term.length > 4 && term.endsWith("es")) {
    const base = term.slice(0, -2);

    if (/[lnrdzjshx]$/u.test(base)) {
      variants.add(base);
    }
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

export function damerauEditDistance(left: string, right: string, limit: number): number {
  if (Math.abs(left.length - right.length) > limit) {
    return limit + 1;
  }

  let beforePrevious: number[] | null = null;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let rowMinimum = row;

    for (let column = 1; column <= right.length; column += 1) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      const up = (previous[column] ?? limit + 1) + 1;
      const leftCell = (current[column - 1] ?? limit + 1) + 1;
      const diagonal = (previous[column - 1] ?? limit + 1) + cost;

      let value = Math.min(up, leftCell, diagonal);

      if (
        row > 1 &&
        column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        const transposition = (beforePrevious?.[column - 2] ?? limit + 1) + 1;

        value = Math.min(value, transposition);
      }

      current[column] = value;
      rowMinimum = Math.min(rowMinimum, value);
    }

    if (rowMinimum > limit) {
      return limit + 1;
    }

    beforePrevious = previous;
    previous = current;
  }

  const distance = previous[right.length] ?? limit + 1;

  return distance > limit ? limit + 1 : distance;
}

export function phoneticToken(token: string): string {
  return token
    .replaceAll("ph", "f")
    .replaceAll("ck", "k")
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
