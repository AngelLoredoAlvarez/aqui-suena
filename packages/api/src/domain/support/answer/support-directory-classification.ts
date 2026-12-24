import {
  damerauEditDistance,
  foldForMatch,
  phoneticToken,
  termVariants,
  tokenizeForMatch,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS,
  type SupportDirectoryClassificationDefinition,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification-lexicon";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import { fuzzyTokenMatch } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export type SupportDirectoryClassification = {
  readonly category: SupportDirectoryClassificationDefinition["category"];
  readonly subcategory: SupportDirectoryClassificationDefinition["subcategory"];
  readonly labelEs: string;
  readonly labelEn: string;
};

export type SupportDirectoryClassificationResolution = {
  readonly classification: SupportDirectoryClassification | null;
  readonly correctedText: string;
  readonly unresolved: boolean;
};

const MINIMUM_TYPO_TOKEN_LENGTH = 5;
const MAXIMUM_TYPO_EDIT_DISTANCE = 2;

type LexiconToken = {
  readonly term: string;
  readonly definitionIndex: number;
};

const CLASSIFICATION_LEXICON_TOKENS: readonly LexiconToken[] = (() => {
  const tokens: LexiconToken[] = [];
  const seen = new Set<string>();

  SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS.forEach((definition, definitionIndex) => {
    for (const value of [...definition.keywords, definition.labelEs, definition.labelEn]) {
      for (const term of tokenizeForMatch(value)) {
        if (term.length < MINIMUM_TYPO_TOKEN_LENGTH) {
          continue;
        }

        const key = `${definitionIndex}:${term}`;

        if (seen.has(key)) {
          continue;
        }

        seen.add(key);
        tokens.push({ term, definitionIndex });
      }
    }
  });

  return tokens;
})();

function asClassification(
  definition: SupportDirectoryClassificationDefinition,
): SupportDirectoryClassification {
  return {
    category: definition.category,
    subcategory: definition.subcategory,
    labelEs: definition.labelEs,
    labelEn: definition.labelEn,
  };
}

function findExactClassification(normalized: string): SupportDirectoryClassification | null {
  if (normalized.length === 0) return null;

  const padded = ` ${normalized} `;

  for (const definition of SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS) {
    if (definition.keywords.some((keyword) => padded.includes(` ${keyword} `))) {
      return asClassification(definition);
    }
  }

  return null;
}

const SEARCH_VERB_PATTERN =
  "busca|busco|buscas|buscamos|buscan|buscando|buscar|busque|busquen|busquemos|buscame|encuentra|encuentrame|encuentras|encuentran|encuentre|encuentren|dame|muestrame|muestra|find|search|show|list";

const TRAILING_DIRECTORY_QUALIFIER_PATTERN =
  "abiert[oa]s?|abren|ahora|a domicilio|delivery|open now|open";

const CATEGORY_CLASSIFICATIONS: readonly {
  readonly classification: SupportDirectoryClassification;
  readonly terms: readonly string[];
}[] = [
  {
    classification: {
      category: "food",
      subcategory: null,
      labelEs: "negocios de comida",
      labelEn: "food businesses",
    },
    terms: ["comida", "comidas", "food"],
  },
  {
    classification: {
      category: "hardware",
      subcategory: null,
      labelEs: "negocios de ferretería",
      labelEn: "hardware stores",
    },
    terms: ["ferreteria", "ferreterias", "hardware"],
  },
  {
    classification: {
      category: "auto-parts",
      subcategory: null,
      labelEs: "negocios de autopartes",
      labelEn: "auto parts stores",
    },
    terms: ["autopartes", "autoparte", "refacciones", "auto parts", "auto part"],
  },
  {
    classification: {
      category: "computing",
      subcategory: null,
      labelEs: "negocios de cómputo",
      labelEn: "computing businesses",
    },
    terms: ["computo", "computos", "computacion", "computing"],
  },
  {
    classification: {
      category: "beauty",
      subcategory: null,
      labelEs: "negocios de belleza",
      labelEn: "beauty businesses",
    },
    terms: ["belleza", "beauty"],
  },
  {
    classification: {
      category: "health",
      subcategory: null,
      labelEs: "negocios de salud",
      labelEn: "health businesses",
    },
    terms: ["salud", "health"],
  },
  {
    classification: {
      category: "trades",
      subcategory: null,
      labelEs: "negocios de oficios",
      labelEn: "trade businesses",
    },
    terms: ["oficios", "oficio", "trade services", "trades", "trade"],
  },
  {
    classification: {
      category: "professional",
      subcategory: null,
      labelEs: "negocios de asesorías",
      labelEn: "professional service businesses",
    },
    terms: [
      "asesorias",
      "asesoria",
      "servicios profesionales",
      "professional services",
      "professional",
    ],
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function categoryTermPattern(terms: readonly string[]): string {
  return [...terms]
    .sort((left, right) => right.length - left.length)
    .map(escapeRegExp)
    .join("|");
}

const CATEGORY_CLASSIFICATION_PATTERNS = CATEGORY_CLASSIFICATIONS.map((entry) => {
  const terms = categoryTermPattern(entry.terms);

  return {
    classification: entry.classification,
    patterns: [
      new RegExp(`\\b(?:negocios?|comercios?)\\s+de\\s+(?:${terms})\\b`, "u"),
      new RegExp(
        `^(?:${SEARCH_VERB_PATTERN})\\s+(?:${terms})(?:\\s+(?:${TRAILING_DIRECTORY_QUALIFIER_PATTERN}))*\\s*$`,
        "u",
      ),
      new RegExp(
        `^(?:que|cuales|quienes)\\s+(?:${terms})(?:\\s+y\\s+(?:servicios|productos))?\\s+(?:hay|existen|estan(?:\\s+registrados?)?)\\s*$`,
        "u",
      ),
      new RegExp(
        `^(?:what|which)\\s+(?:${terms})(?:\\s+(?:businesses|stores|services|shops|places))?\\s+(?:are there|exist|is there)\\s*$`,
        "u",
      ),
    ],
  };
});

function findCategoryClassification(normalized: string): SupportDirectoryClassification | null {
  for (const entry of CATEGORY_CLASSIFICATION_PATTERNS) {
    if (entry.patterns.some((pattern) => pattern.test(normalized))) {
      return { ...entry.classification };
    }
  }

  return null;
}

function samePhoneticLetters(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return [...left].sort().join("") === [...right].sort().join("");
}

function classificationTokenMatches(token: string, term: string): boolean {
  if (token === term) {
    return false;
  }

  if (token.length < MINIMUM_TYPO_TOKEN_LENGTH || term.length < MINIMUM_TYPO_TOKEN_LENGTH) {
    return false;
  }

  const tokenVariants = termVariants(token);
  const termVariantsList = termVariants(term);

  if (tokenVariants.some((variant) => termVariantsList.includes(variant))) {
    return false;
  }

  const tokenPhonetic = phoneticToken(token);
  const termPhonetic = phoneticToken(term);

  if (tokenPhonetic === termPhonetic) {
    return true;
  }

  const distance = damerauEditDistance(tokenPhonetic, termPhonetic, MAXIMUM_TYPO_EDIT_DISTANCE);

  if (distance > MAXIMUM_TYPO_EDIT_DISTANCE) {
    return false;
  }

  if (samePhoneticLetters(tokenPhonetic, termPhonetic)) {
    return true;
  }

  if (!fuzzyTokenMatch(token, term)) {
    return false;
  }

  return distance <= 1;
}

export function resolveSupportDirectoryClassification(
  message: string,
): SupportDirectoryClassificationResolution {
  const normalized = foldForMatch(message);

  if (normalized.length === 0) {
    return { classification: null, correctedText: normalized, unresolved: false };
  }

  const exact = findExactClassification(normalized);

  if (exact !== null) {
    return { classification: exact, correctedText: normalized, unresolved: false };
  }

  const category = findCategoryClassification(normalized);

  if (category !== null) {
    return { classification: category, correctedText: normalized, unresolved: false };
  }

  const tokens = normalized.split(" ").filter((token) => token.length > 0);

  const tokenMatches = tokens.map((token, index) => {
    const matches = new Map<number, { readonly term: string; readonly distance: number }>();

    for (const candidate of CLASSIFICATION_LEXICON_TOKENS) {
      if (!classificationTokenMatches(token, candidate.term)) {
        continue;
      }

      const distance = damerauEditDistance(
        phoneticToken(token),
        phoneticToken(candidate.term),
        MAXIMUM_TYPO_EDIT_DISTANCE,
      );
      const current = matches.get(candidate.definitionIndex);

      if (
        current === undefined ||
        distance < current.distance ||
        (distance === current.distance && candidate.term.length > current.term.length)
      ) {
        matches.set(candidate.definitionIndex, { term: candidate.term, distance });
      }
    }

    return { token, index, matches };
  });

  const matched = tokenMatches.filter((entry) => entry.matches.size > 0);

  if (matched.length === 0) {
    return { classification: null, correctedText: normalized, unresolved: false };
  }

  const definitionIndexes = new Set<number>();
  let ambiguous = false;

  for (const entry of matched) {
    if (entry.matches.size > 1) {
      ambiguous = true;
    }

    for (const definitionIndex of entry.matches.keys()) {
      definitionIndexes.add(definitionIndex);
    }
  }

  if (ambiguous || definitionIndexes.size !== 1) {
    return { classification: null, correctedText: normalized, unresolved: true };
  }

  const definitionIndex = [...definitionIndexes][0];

  if (definitionIndex === undefined) {
    return { classification: null, correctedText: normalized, unresolved: false };
  }

  const corrections = new Map<number, string>();

  for (const entry of matched) {
    const match = entry.matches.get(definitionIndex);

    if (match !== undefined) {
      corrections.set(entry.index, match.term);
    }
  }

  const correctedText = tokens.map((token, index) => corrections.get(index) ?? token).join(" ");
  const correctedClassification = findExactClassification(correctedText);
  const expectedDefinition = SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS[definitionIndex];

  if (
    correctedClassification === null ||
    expectedDefinition === undefined ||
    correctedClassification.category !== expectedDefinition.category ||
    correctedClassification.subcategory !== expectedDefinition.subcategory
  ) {
    return { classification: null, correctedText: normalized, unresolved: true };
  }

  return {
    classification: correctedClassification,
    correctedText,
    unresolved: false,
  };
}

export function findSupportDirectoryClassification(
  message: string,
): SupportDirectoryClassification | null {
  return resolveSupportDirectoryClassification(message).classification;
}

export function supportDirectoryClassificationLabel(
  classification: SupportDirectoryClassification,
  locale: SupportLocale,
): string {
  return locale === "es" ? classification.labelEs : classification.labelEn;
}

export function stripSupportDirectoryClassificationKeywords(
  message: string,
  classification: SupportDirectoryClassification,
): string {
  const definition = SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS.find(
    (entry) =>
      entry.category === classification.category &&
      entry.subcategory === classification.subcategory,
  );

  if (definition === undefined) return message;

  const productQueryKeywords = new Set(
    (definition.productQueryKeywords ?? []).map((keyword) => foldForMatch(keyword)),
  );

  const removableKeywords = definition.keywords
    .map((keyword) => foldForMatch(keyword))
    .filter((keyword) => !productQueryKeywords.has(keyword))
    .map((keyword) => keyword.split(" ").filter((token) => token.length > 0))
    .filter((tokens) => tokens.length > 0)
    .sort((left, right) => right.length - left.length);

  const tokens = foldForMatch(message)
    .split(" ")
    .filter((token) => token.length > 0);

  const removed = new Array<boolean>(tokens.length).fill(false);

  for (const keywordTokens of removableKeywords) {
    for (let start = 0; start + keywordTokens.length <= tokens.length; start += 1) {
      if (!keywordTokens.every((token, offset) => tokens[start + offset] === token)) {
        continue;
      }

      for (let offset = 0; offset < keywordTokens.length; offset += 1) {
        removed[start + offset] = true;
      }
    }
  }

  return tokens.filter((_, index) => !removed[index]).join(" ");
}
