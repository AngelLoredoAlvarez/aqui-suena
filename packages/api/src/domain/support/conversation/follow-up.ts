export const MAX_CONTEXTUAL_QUERY_CHARACTERS = 500;

const MAX_FOLLOW_UP_CHARACTERS = 80;

const FOLLOW_UP_PATTERNS: readonly RegExp[] = [
  /^(y|e|también|tambien|además|ademas|ahora)\b/u,
  /^(esos|esas|estos|estas|aquellos|aquellas|ese|esa|eso)\b/u,
  /^(el|la|los|las)\s+(que|de|del|mismo|misma|mismos|mismas)\b/u,
  /^(alguno|alguna|algunos|algunas|otro|otra|otros|otras)\b/u,
  /^de\s+(esos|esas|ellos|ellas|estos|estas|ahí|ahi|allí|alli|los|las)\b/u,
  /^(cu[aá]l|cu[aá]les)\s+de\b/u,
  /^(el|la)\s+(primero|primera|segundo|segunda|tercero|tercera|[uú]ltimo|[uú]ltima)\b/u,
  /^(muéstrame|muestrame|dame|enséñame|ensename)\s+(otro|otra|m[aá]s)\b/u,
];

function normalized(message: string): string {
  return message
    .trim()
    .replace(/^[¿¡]+/u, "")
    .toLowerCase();
}

export function isFollowUpMessage(message: string): boolean {
  const text = normalized(message);

  if (text.length === 0 || text.length > MAX_FOLLOW_UP_CHARACTERS) {
    return false;
  }

  return FOLLOW_UP_PATTERNS.some((pattern) => pattern.test(text));
}

export function combineContextualQuery(previousUserMessage: string, current: string): string {
  const combined = `${previousUserMessage.trim()} ${current.trim()}`;

  return combined.length > MAX_CONTEXTUAL_QUERY_CHARACTERS
    ? combined.slice(-MAX_CONTEXTUAL_QUERY_CHARACTERS)
    : combined;
}

export function contextualQuery(current: string, previousUserMessage?: string): string {
  const currentText = current.trim();

  if (previousUserMessage === undefined || !isFollowUpMessage(currentText)) {
    return currentText;
  }

  return combineContextualQuery(previousUserMessage, currentText);
}
