import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import { combineContextualQuery } from "@aqui-suena/api/domain/support/conversation/follow-up";

const MAX_CLARIFICATION_ANSWER_CHARACTERS = 80;

const CATEGORY_ANSWERS: readonly {
  readonly keywords: readonly string[];
  readonly query: string;
}[] = [
  {
    keywords: ["comida", "comidas", "food"],
    query: "negocios de comida",
  },
  {
    keywords: ["plomeria", "plomero", "plomeros", "plumbing"],
    query: "plomeros",
  },
  {
    keywords: ["ferreteria", "ferreterias", "hardware"],
    query: "negocios de ferreteria",
  },
];

export function isDirectoryClarificationMessage(message: string): boolean {
  const trimmed = message.trim();

  return (
    trimmed === SUPPORT_FALLBACKS.directoryClarification.es ||
    trimmed === SUPPORT_FALLBACKS.directoryClarification.en
  );
}

function parseClarificationAnswer(message: string): string | null {
  const normalized = foldForMatch(message);

  if (normalized.length === 0 || normalized.length > MAX_CLARIFICATION_ANSWER_CHARACTERS) {
    return null;
  }

  let words = normalized.split(" ");
  let leadingReference = false;

  if (words[0] === "algo") {
    words = words.slice(1);
    leadingReference = true;
  }

  if (words[0] === "de" || words[0] === "del") {
    words = words.slice(1);
    leadingReference = true;
  }

  const joined = words.join(" ");

  if (joined === "a domicilio" || joined === "domicilio" || joined === "delivery") {
    return "a domicilio";
  }

  let delivery = false;

  if (joined.endsWith(" a domicilio")) {
    delivery = true;
    words = words.slice(0, -2);
  } else if (words.at(-1) === "domicilio" || words.at(-1) === "delivery") {
    delivery = true;
    words = words.slice(0, -1);
  }

  if (words.length === 0) {
    return delivery ? "a domicilio" : null;
  }

  const phrase = words.join(" ");
  const category = CATEGORY_ANSWERS.find((answer) => answer.keywords.includes(phrase));

  if (category !== undefined) {
    return delivery ? `${category.query} a domicilio` : category.query;
  }

  if (!leadingReference) {
    return null;
  }

  return delivery ? `${phrase} a domicilio` : phrase;
}

export function directoryClarificationFollowUpQuery(
  message: string,
  previousUserMessage?: string,
): string | null {
  const answer = parseClarificationAnswer(message);

  if (answer === null) {
    return null;
  }

  return previousUserMessage === undefined
    ? answer
    : combineContextualQuery(previousUserMessage, answer);
}
