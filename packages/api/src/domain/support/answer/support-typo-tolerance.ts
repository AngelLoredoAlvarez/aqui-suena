import {
  damerauEditDistance,
  editDistance,
  foldForMatch,
  phoneticToken,
  termVariants,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { supportDirectoryClassificationVocabularyTexts } from "@aqui-suena/api/domain/support/answer/support-directory-classification-lexicon";

const FUZZY_MIN_LENGTH = 5;
const FUZZY_FOUR_LENGTH = 4;
const FUZZY_MIN_QUERY_LENGTH = 4;
const FUZZY_PREFIX_LENGTH = 3;
const FUZZY_TRIGRAM_THRESHOLD = 0.3;
const FUZZY_EDIT_DISTANCE_LIMIT = 3;
const MAX_VOCABULARY_TERMS = 500;
const MAX_VOCABULARY_TOKEN_LENGTH = 40;
const MAX_VOCABULARY_JOINED_WORDS = 3;
const MAX_VOCABULARY_BUSINESS_NAMES = 200;
const MAX_KNOWN_TERM_LENGTH = 80;
const MAX_KNOWN_TERM_TOKENS = 6;

export const SUPPORT_VOCABULARY_MAX_TERMS = MAX_VOCABULARY_TERMS;
export const SUPPORT_VOCABULARY_MAX_BUSINESS_NAMES = MAX_VOCABULARY_BUSINESS_NAMES;
export const SUPPORT_VOCABULARY_CANDIDATE_LIMIT = 200;

export type SupportVocabulary = {
  readonly terms: ReadonlySet<string>;
  readonly businessNames: readonly string[];
  readonly variants?: ReadonlyMap<string, string>;
};

export interface SupportVocabularySource {
  load(): Promise<SupportVocabulary>;
}

function trigrams(value: string): Set<string> {
  const result = new Set<string>();

  for (let index = 0; index + 3 <= value.length; index += 1) {
    result.add(value.slice(index, index + 3));
  }

  return result;
}

function trigramSimilarity(left: string, right: string): number {
  const leftTrigrams = trigrams(left);
  const rightTrigrams = trigrams(right);

  if (leftTrigrams.size === 0 || rightTrigrams.size === 0) {
    return 0;
  }

  let shared = 0;

  for (const trigram of leftTrigrams) {
    if (rightTrigrams.has(trigram)) {
      shared += 1;
    }
  }

  return (2 * shared) / (leftTrigrams.size + rightTrigrams.size);
}

function commonPrefixLength(left: string, right: string): number {
  const limit = Math.min(left.length, right.length);
  let index = 0;

  while (index < limit && left.charAt(index) === right.charAt(index)) {
    index += 1;
  }

  return index;
}

function editLimitFor(length: number): number {
  if (length <= 6) {
    return 1;
  }

  if (length <= 7) {
    return 2;
  }

  return 3;
}

export function isLeadingLetterVariant(left: string, right: string): boolean {
  const shorter = left.length <= right.length ? left : right;
  const longer = left.length <= right.length ? right : left;

  return (
    shorter.length >= FUZZY_MIN_LENGTH &&
    longer.length - shorter.length === 1 &&
    longer.endsWith(shorter)
  );
}

function fuzzyFourTokenMatch(leftPhonetic: string, rightPhonetic: string): boolean {
  if (leftPhonetic === rightPhonetic) {
    return true;
  }

  if (commonPrefixLength(leftPhonetic, rightPhonetic) < FUZZY_PREFIX_LENGTH) {
    return false;
  }

  if (editDistance(leftPhonetic, rightPhonetic, 1) > 1) {
    return false;
  }

  return trigramSimilarity(leftPhonetic, rightPhonetic) >= FUZZY_TRIGRAM_THRESHOLD;
}

export function fuzzyTokenMatch(left: string, right: string): boolean {
  if (left === right) {
    return true;
  }

  const leftPhonetic = phoneticToken(left);
  const rightPhonetic = phoneticToken(right);

  if (left.length === FUZZY_FOUR_LENGTH && right.length === FUZZY_FOUR_LENGTH) {
    return fuzzyFourTokenMatch(leftPhonetic, rightPhonetic);
  }

  if (left.length < FUZZY_MIN_LENGTH || right.length < FUZZY_MIN_LENGTH) {
    return false;
  }

  if (leftPhonetic === rightPhonetic) {
    return true;
  }

  if (isLeadingLetterVariant(leftPhonetic, rightPhonetic)) {
    return true;
  }

  if (commonPrefixLength(leftPhonetic, rightPhonetic) < FUZZY_PREFIX_LENGTH) {
    return false;
  }

  const longest = Math.max(leftPhonetic.length, rightPhonetic.length);
  const limit = editLimitFor(longest);

  if (Math.abs(leftPhonetic.length - rightPhonetic.length) > limit) {
    return false;
  }

  const distance = damerauEditDistance(leftPhonetic, rightPhonetic, limit);

  if (distance > limit) {
    return false;
  }

  if (longest >= 7 && distance <= 2) {
    return true;
  }

  return trigramSimilarity(leftPhonetic, rightPhonetic) >= FUZZY_TRIGRAM_THRESHOLD;
}

function addVocabularyTerm(terms: Set<string>, value: string): void {
  if (value.length < 2 || value.length > MAX_VOCABULARY_TOKEN_LENGTH) {
    return;
  }

  if (terms.size >= MAX_VOCABULARY_TERMS && !terms.has(value)) {
    return;
  }

  terms.add(value);
}

function addVocabularyText(terms: Set<string>, value: string): void {
  const words = foldForMatch(value).match(/[a-z0-9]+/gu) ?? [];

  for (const word of words) {
    addVocabularyTerm(terms, word);
  }

  for (let size = 2; size <= MAX_VOCABULARY_JOINED_WORDS; size += 1) {
    for (let index = 0; index + size <= words.length; index += 1) {
      addVocabularyTerm(terms, words.slice(index, index + size).join(""));
    }
  }
}

export type SupportVocabularyInput = {
  readonly productNames: readonly string[];
  readonly productDescriptions?: readonly string[];
  readonly categoryNames: readonly string[];
  readonly businessNames: readonly string[];
  readonly serviceNames?: readonly string[];
  readonly serviceDescriptions?: readonly string[];
};

export type SupportVocabularyTermEntry = {
  readonly term: string;
  readonly phonetic: string;
  readonly phoneticPrefix: string;
  readonly phoneticTail: string;
};

function collectCatalogVocabularyTerms(input: SupportVocabularyInput): Set<string> {
  const terms = new Set<string>();

  for (const name of input.categoryNames) {
    addVocabularyText(terms, name);
  }

  for (const name of input.businessNames) {
    addVocabularyText(terms, name);
  }

  for (const name of input.productNames) {
    addVocabularyText(terms, name);
  }

  for (const description of input.productDescriptions ?? []) {
    addVocabularyText(terms, description);
  }

  for (const name of input.serviceNames ?? []) {
    addVocabularyText(terms, name);
  }

  for (const description of input.serviceDescriptions ?? []) {
    addVocabularyText(terms, description);
  }

  return terms;
}

function collectVocabularyTerms(input: SupportVocabularyInput): Set<string> {
  const terms = new Set<string>();

  for (const text of supportDirectoryClassificationVocabularyTexts()) {
    addVocabularyText(terms, text);
  }

  for (const term of collectCatalogVocabularyTerms(input)) {
    addVocabularyTerm(terms, term);
  }

  return terms;
}

export function buildSupportVocabularyEntries(
  input: SupportVocabularyInput,
): SupportVocabularyTermEntry[] {
  return [...collectCatalogVocabularyTerms(input)].sort().map((term) => {
    const phonetic = phoneticToken(term);

    return {
      term,
      phonetic,
      phoneticPrefix: phonetic.slice(0, 3),
      phoneticTail: phonetic.slice(1),
    };
  });
}

export function buildSupportVocabulary(input: SupportVocabularyInput): SupportVocabulary {
  const terms = collectVocabularyTerms(input);
  const businessNames: string[] = [];
  const seenBusinessNames = new Set<string>();

  for (const name of input.businessNames) {
    const normalized = foldForMatch(name);

    if (normalized.length === 0 || seenBusinessNames.has(normalized)) {
      continue;
    }

    seenBusinessNames.add(normalized);
    businessNames.push(normalized);

    if (businessNames.length >= MAX_VOCABULARY_BUSINESS_NAMES) {
      break;
    }
  }

  return { terms, businessNames };
}

function hasKnownVariant(value: string, terms: ReadonlySet<string>): boolean {
  const variants = new Set(termVariants(value));

  for (const candidate of terms) {
    if (termVariants(candidate).some((variant) => variants.has(variant))) {
      return true;
    }
  }

  return false;
}

export function isKnownVocabularyTerm(term: string, vocabulary: SupportVocabulary): boolean {
  const normalized = foldForMatch(term);

  if (normalized.length < 2 || normalized.length > MAX_KNOWN_TERM_LENGTH) {
    return false;
  }

  if (vocabulary.businessNames.includes(normalized)) {
    return true;
  }

  const tokens = normalized.split(" ").filter((token) => token.length > 0);

  if (tokens.length === 0 || tokens.length > MAX_KNOWN_TERM_TOKENS) {
    return false;
  }

  if (hasKnownVariant(tokens.join(""), vocabulary.terms)) {
    return true;
  }

  return tokens.every((token) => hasKnownVariant(token, vocabulary.terms));
}

export function correctTermWithVocabulary(
  term: string,
  vocabulary: SupportVocabulary,
): string | null {
  const normalized = foldForMatch(term);

  if (
    normalized.length < FUZZY_MIN_QUERY_LENGTH ||
    normalized.length > MAX_VOCABULARY_TOKEN_LENGTH
  ) {
    return null;
  }

  if (isKnownVocabularyTerm(normalized, vocabulary)) {
    return null;
  }

  const learned = vocabulary.variants?.get(normalized);

  if (learned !== undefined && learned !== normalized && vocabulary.terms.has(learned)) {
    return learned;
  }

  const normalizedPhonetic = phoneticToken(normalized);

  let best: { readonly term: string; readonly distance: number } | null = null;
  let ambiguous = false;

  for (const candidate of vocabulary.terms) {
    if (!fuzzyTokenMatch(normalized, candidate)) {
      continue;
    }

    const distance = damerauEditDistance(
      normalizedPhonetic,
      phoneticToken(candidate),
      FUZZY_EDIT_DISTANCE_LIMIT,
    );

    if (best === null || distance < best.distance) {
      best = { term: candidate, distance };
      ambiguous = false;
      continue;
    }

    if (distance === best.distance) {
      if (candidate.length > best.term.length) {
        best = { term: candidate, distance };
        ambiguous = false;
      } else if (candidate.length === best.term.length && candidate !== best.term) {
        ambiguous = true;
      }
    }
  }

  return best === null || ambiguous ? null : best.term;
}
