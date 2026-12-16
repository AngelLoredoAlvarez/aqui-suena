import type {
  BusinessCategory,
  BusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";

export type SupportDirectoryClassification = {
  readonly category: BusinessCategory;
  readonly subcategory: BusinessSubcategory | null;
  readonly labelEs: string;
  readonly labelEn: string;
};

const SUPPORT_DIRECTORY_CLASSIFICATIONS: readonly (SupportDirectoryClassification & {
  readonly keywords: readonly string[];
})[] = [
  {
    category: "trades",
    subcategory: "electrician",
    labelEs: "electricistas",
    labelEn: "electricians",
    keywords: ["electricista", "electricistas", "electrician", "electricians"],
  },
  {
    category: "trades",
    subcategory: "plumber",
    labelEs: "plomeros",
    labelEn: "plumbers",
    keywords: ["plomero", "plomeros", "plomeria", "plomerias", "plumber", "plumbers", "plumbing"],
  },
  {
    category: "trades",
    subcategory: "mason",
    labelEs: "albañiles",
    labelEn: "masons",
    keywords: ["albanil", "albaniles", "albanileria", "mason", "masons"],
  },
  {
    category: "trades",
    subcategory: "carpenter",
    labelEs: "carpinteros",
    labelEn: "carpenters",
    keywords: ["carpintero", "carpinteros", "carpinteria", "carpenter", "carpenters"],
  },
  {
    category: "trades",
    subcategory: "painter",
    labelEs: "pintores",
    labelEn: "painters",
    keywords: ["pintor", "pintores", "painter", "painters"],
  },
  {
    category: "trades",
    subcategory: "welder",
    labelEs: "herreros",
    labelEn: "welders",
    keywords: ["herrero", "herreros", "herreria", "soldador", "soldadores", "welder", "welders"],
  },
  {
    category: "trades",
    subcategory: "locksmith",
    labelEs: "cerrajeros",
    labelEn: "locksmiths",
    keywords: ["cerrajero", "cerrajeros", "cerrajeria", "locksmith", "locksmiths"],
  },
  {
    category: "trades",
    subcategory: "hvac",
    labelEs: "clima y A/C",
    labelEn: "HVAC",
    keywords: ["hvac", "clima", "climas", "climatizacion", "aire acondicionado"],
  },
  {
    category: "trades",
    subcategory: "gardener",
    labelEs: "jardineros",
    labelEn: "gardeners",
    keywords: ["jardinero", "jardineros", "jardineria", "gardener", "gardeners"],
  },
  {
    category: "trades",
    subcategory: "mechanic",
    labelEs: "mecánicos",
    labelEn: "mechanics",
    keywords: ["mecanico", "mecanicos", "mechanic", "mechanics"],
  },
  {
    category: "trades",
    subcategory: "cleaning",
    labelEs: "limpieza",
    labelEn: "cleaning",
    keywords: ["limpieza", "cleaning"],
  },
  {
    category: "trades",
    subcategory: "laundry",
    labelEs: "lavanderías",
    labelEn: "laundries",
    keywords: ["lavanderia", "lavanderias", "laundry", "laundries"],
  },
  {
    category: "trades",
    subcategory: "pest-control",
    labelEs: "fumigación",
    labelEn: "pest control",
    keywords: [
      "fumigacion",
      "fumigador",
      "fumigadores",
      "fumigadora",
      "fumigadoras",
      "pest control",
    ],
  },
  {
    category: "health",
    subcategory: "dentist",
    labelEs: "dentistas",
    labelEn: "dentists",
    keywords: ["dentista", "dentistas", "dentist", "dentists"],
  },
  {
    category: "professional",
    subcategory: "lawyer",
    labelEs: "abogados",
    labelEn: "lawyers",
    keywords: ["abogado", "abogados", "lawyer", "lawyers"],
  },
  {
    category: "professional",
    subcategory: "accountant",
    labelEs: "contadores",
    labelEn: "accountants",
    keywords: ["contador", "contadores", "accountant", "accountants"],
  },
  {
    category: "professional",
    subcategory: "notary",
    labelEs: "notarios",
    labelEn: "notaries",
    keywords: ["notario", "notarios", "notaria", "notarias", "notary", "notaries"],
  },
];

export function findSupportDirectoryClassification(
  message: string,
): SupportDirectoryClassification | null {
  const normalized = foldForMatch(message);

  if (normalized.length === 0) return null;

  const padded = ` ${normalized} `;

  for (const entry of SUPPORT_DIRECTORY_CLASSIFICATIONS) {
    if (entry.keywords.some((keyword) => padded.includes(` ${keyword} `))) {
      return {
        category: entry.category,
        subcategory: entry.subcategory,
        labelEs: entry.labelEs,
        labelEn: entry.labelEn,
      };
    }
  }

  return null;
}

export function supportDirectoryClassificationLabel(
  classification: SupportDirectoryClassification,
  locale: SupportLocale,
): string {
  return locale === "es" ? classification.labelEs : classification.labelEn;
}
