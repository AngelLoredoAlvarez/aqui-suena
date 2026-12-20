import type { SupportDirectoryClassification } from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";

export type SupportCategoryGuideKey =
  | "food"
  | "hardware"
  | "auto-parts"
  | "computing"
  | "dentist"
  | "beauty"
  | "health"
  | "trades"
  | "professional";

export const SUPPORT_CATEGORY_GUIDE_OFFERING_LIMIT = 4;
const MAX_VISIBLE_OFFERINGS = 3;

type CategoryGuideCopy = {
  readonly es: {
    readonly generic: string;
    readonly prefix: string;
    readonly invitation: string;
  };
  readonly en: {
    readonly generic: string;
    readonly prefix: string;
    readonly invitation: string;
  };
};

const CATEGORY_GUIDES: Readonly<Record<SupportCategoryGuideKey, CategoryGuideCopy>> = {
  food: {
    es: {
      generic:
        "Actualmente hay negocios de comida registrados. Si me dices qué se te antoja, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que venden",
      invitation: "Si me dices qué se te antoja, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently food businesses registered. If you tell me what you're craving, I can give you more specific information.",
      prefix: "There are currently registered businesses selling",
      invitation: "If you tell me what you're craving, I can give you more specific information.",
    },
  },
  hardware: {
    es: {
      generic:
        "Actualmente hay negocios de ferretería registrados. Si me dices qué necesitas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que venden",
      invitation: "Si me dices qué necesitas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently hardware stores registered. If you tell me what you need, I can give you more specific information.",
      prefix: "There are currently registered businesses selling",
      invitation: "If you tell me what you need, I can give you more specific information.",
    },
  },
  "auto-parts": {
    es: {
      generic:
        "Actualmente hay negocios de autopartes registrados. Si me dices qué refacción o servicio buscas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que venden",
      invitation:
        "Si me dices qué refacción o servicio buscas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently auto parts stores registered. If you tell me what part or service you need, I can give you more specific information.",
      prefix: "There are currently registered businesses selling",
      invitation:
        "If you tell me what part or service you need, I can give you more specific information.",
    },
  },
  computing: {
    es: {
      generic:
        "Actualmente hay negocios de cómputo registrados. Si me dices qué equipo o servicio buscas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que venden",
      invitation:
        "Si me dices qué equipo o servicio buscas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently computing businesses registered. If you tell me what equipment or service you need, I can give you more specific information.",
      prefix: "There are currently registered businesses selling",
      invitation:
        "If you tell me what equipment or service you need, I can give you more specific information.",
    },
  },
  dentist: {
    es: {
      generic:
        "Actualmente hay dentistas registrados. Si me dices qué servicio buscas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que ofrecen",
      invitation: "Si me dices qué servicio buscas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently dentists registered. If you tell me what service you need, I can give you more specific information.",
      prefix: "There are currently registered businesses offering",
      invitation: "If you tell me what service you need, I can give you more specific information.",
    },
  },
  beauty: {
    es: {
      generic:
        "Actualmente hay negocios de belleza registrados. Si me dices qué servicio buscas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que ofrecen",
      invitation: "Si me dices qué servicio buscas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently beauty businesses registered. If you tell me what service you need, I can give you more specific information.",
      prefix: "There are currently registered businesses offering",
      invitation: "If you tell me what service you need, I can give you more specific information.",
    },
  },
  health: {
    es: {
      generic:
        "Actualmente hay negocios de salud registrados. Si me dices qué servicio buscas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que ofrecen",
      invitation: "Si me dices qué servicio buscas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently health businesses registered. If you tell me what service you need, I can give you more specific information.",
      prefix: "There are currently registered businesses offering",
      invitation: "If you tell me what service you need, I can give you more specific information.",
    },
  },
  trades: {
    es: {
      generic:
        "Actualmente hay negocios de oficios y servicios registrados. Si me dices qué necesitas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que ofrecen",
      invitation: "Si me dices qué necesitas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently trade services registered. If you tell me what you need, I can give you more specific information.",
      prefix: "There are currently registered businesses offering",
      invitation: "If you tell me what you need, I can give you more specific information.",
    },
  },
  professional: {
    es: {
      generic:
        "Actualmente hay negocios de asesorías registrados. Si me dices qué servicio buscas, puedo darte información más específica.",
      prefix: "Actualmente hay registrados negocios que ofrecen",
      invitation: "Si me dices qué servicio buscas, puedo darte información más específica.",
    },
    en: {
      generic:
        "There are currently professional services registered. If you tell me what service you need, I can give you more specific information.",
      prefix: "There are currently registered businesses offering",
      invitation: "If you tell me what service you need, I can give you more specific information.",
    },
  },
};

function guideKey(classification: SupportDirectoryClassification): SupportCategoryGuideKey {
  if (classification.category === "health" && classification.subcategory === "dentist") {
    return "dentist";
  }

  if (
    classification.category === "food" ||
    classification.category === "hardware" ||
    classification.category === "auto-parts" ||
    classification.category === "computing" ||
    classification.category === "beauty" ||
    classification.category === "health" ||
    classification.category === "trades" ||
    classification.category === "professional"
  ) {
    return classification.category;
  }

  return "professional";
}

function lowerFirst(value: string, locale: SupportLocale): string {
  const [first = "", ...rest] = [...value];

  if (first.length === 0) {
    return value;
  }

  return `${first.toLocaleLowerCase(locale === "es" ? "es-MX" : "en-US")}${rest.join("")}`;
}

function dedupeOfferings(offerings: readonly string[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const offering of offerings) {
    const name = offering.trim();

    if (name.length === 0) {
      continue;
    }

    const key = name.toLocaleLowerCase("es-MX");

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    names.push(name);
  }

  return names;
}

function formatOfferings(offerings: readonly string[], locale: SupportLocale): string | null {
  const names = dedupeOfferings(offerings);

  if (names.length === 0) {
    return null;
  }

  const visible = names.slice(0, MAX_VISIBLE_OFFERINGS).map((name) => lowerFirst(name, locale));
  const hasMore = names.length > MAX_VISIBLE_OFFERINGS;
  const conjunction = locale === "es" ? "y" : "and";
  const more = locale === "es" ? "y más" : "and more";

  if (visible.length === 1) {
    return hasMore ? `${visible[0]} ${more}` : (visible[0] ?? null);
  }

  if (visible.length === 2) {
    return hasMore
      ? `${visible[0]}, ${visible[1]} ${more}`
      : `${visible[0]} ${conjunction} ${visible[1]}`;
  }

  return hasMore
    ? `${visible[0]}, ${visible[1]}, ${visible[2]} ${more}`
    : `${visible[0]}, ${visible[1]} ${conjunction} ${visible[2]}`;
}

export function isSupportCategoryGuideQuestion(normalizedMessage: string): boolean {
  const text = normalizedMessage.trim();

  return (
    /^(?:que|cuales|quienes)\s+.+\s+(?:hay|existen|estan(?:\s+registrados?)?)$/u.test(text) ||
    /^(?:what|which)\s+.+\s+(?:are there|exist|is there)$/u.test(text)
  );
}

export function supportCategoryGuideReply(input: {
  readonly classification: SupportDirectoryClassification;
  readonly locale: SupportLocale;
  readonly offerings: readonly string[];
}): string {
  const copy = CATEGORY_GUIDES[guideKey(input.classification)][input.locale];
  const formatted = formatOfferings(input.offerings, input.locale);

  if (formatted === null) {
    return copy.generic;
  }

  return `${copy.prefix} ${formatted}. ${copy.invitation}`;
}
