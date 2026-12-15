import {
  termVariants,
  tokenizeForMatch,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { MAX_JOINED_TOKEN_WINDOW } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { fuzzyTokenMatch } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

type TokenCandidate = {
  readonly text: string;
  readonly indexes: readonly number[];
};

function tokenCandidates(tokens: readonly string[]): TokenCandidate[] {
  const candidates: TokenCandidate[] = tokens.map((token, index) => ({
    text: token,
    indexes: [index],
  }));

  for (let size = 2; size <= MAX_JOINED_TOKEN_WINDOW; size += 1) {
    for (let start = 0; start + size <= tokens.length; start += 1) {
      candidates.push({
        text: tokens.slice(start, start + size).join(""),
        indexes: Array.from({ length: size }, (_, offset) => start + offset),
      });
    }
  }

  return candidates;
}

export function termMatchesToken(term: string, candidate: string): boolean {
  if (term === candidate) {
    return true;
  }

  const candidateVariants = termVariants(candidate);

  if (termVariants(term).some((variant) => candidateVariants.includes(variant))) {
    return true;
  }

  return fuzzyTokenMatch(term, candidate);
}

export function isTermGroundedInMessage(term: string, originalMessage: string): boolean {
  const termTokens = tokenizeForMatch(term);
  const originalTokens = tokenizeForMatch(originalMessage);

  if (termTokens.length === 0 || originalTokens.length === 0) {
    return false;
  }

  const candidates = tokenCandidates(originalTokens);

  const grounded = (value: string): boolean =>
    candidates.some((candidate) => termMatchesToken(value, candidate.text));

  if (grounded(termTokens.join(""))) {
    return true;
  }

  return termTokens.every((token) => grounded(token));
}

export function allowedTokenIndexes(
  tokens: readonly string[],
  allowedTerms: readonly string[],
): ReadonlySet<number> {
  const candidates = tokenCandidates(tokens);
  const allowed = new Set<number>();

  const mark = (term: string): void => {
    for (const candidate of candidates) {
      if (!termMatchesToken(term, candidate.text)) {
        continue;
      }

      for (const index of candidate.indexes) {
        allowed.add(index);
      }
    }
  };

  for (const rawTerm of allowedTerms) {
    const termTokens = tokenizeForMatch(rawTerm);

    for (const termToken of termTokens) {
      mark(termToken);
    }

    if (termTokens.length > 1) {
      mark(termTokens.join(""));
    }
  }

  return allowed;
}
