import type {
  BusinessCategory,
  BusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";

export type SupportDirectoryClassificationDefinition = {
  readonly category: BusinessCategory;
  readonly subcategory: BusinessSubcategory | null;
  readonly labelEs: string;
  readonly labelEn: string;
  readonly keywords: readonly string[];
  readonly productQueryKeywords?: readonly string[];
};

export const SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS: readonly SupportDirectoryClassificationDefinition[] =
  [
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
      productQueryKeywords: ["aire acondicionado"],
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

export function supportDirectoryClassificationVocabularyTexts(): readonly string[] {
  const texts = new Set<string>();

  for (const definition of SUPPORT_DIRECTORY_CLASSIFICATION_DEFINITIONS) {
    for (const value of [...definition.keywords, definition.labelEs, definition.labelEn]) {
      const folded = foldForMatch(value);

      if (folded.length > 0) {
        texts.add(folded);
      }
    }
  }

  return [...texts];
}
