export type SupportTypoLocale = "es" | "en";

export type SupportTypoCategory =
  | "missing-letter"
  | "extra-letter"
  | "substituted-letter"
  | "accents"
  | "chat-abbreviation"
  | "joined-split"
  | "full-phrase"
  | "negative";

export type SupportTypoCatalogItem = {
  readonly id: string;
  readonly productName: string;
  readonly productDescription: string;
  readonly businessName: string;
};

export type SupportTypoCorpusCase = {
  readonly id: string;
  readonly locale: SupportTypoLocale;
  readonly category: SupportTypoCategory;
  readonly message: string;
  readonly expectedProductId: string | null;
  readonly expectedNormalized?: string;
};

export type SupportTypoTokenCheck = {
  readonly left: string;
  readonly right: string;
  readonly expected: boolean;
};

export type SupportTypoCorrectionCheck = {
  readonly input: string;
  readonly expected: string | null;
};

export type SupportTypoLabelCheck = {
  readonly message: string;
  readonly locale: SupportTypoLocale;
  readonly expectedLabel: string;
};

export type SupportTypoSuggestionCheck = {
  readonly id: string;
  readonly locale: SupportTypoLocale;
  readonly message: string;
  readonly expected: readonly {
    readonly kind: "corrected_query" | "product" | "category";
    readonly label: string;
    readonly query: string;
  }[];
};

export const supportTypoCatalog: readonly SupportTypoCatalogItem[] = [
  {
    id: "hamburguesa-clasica",
    productName: "Hamburguesa clásica",
    productDescription: "Carne de res, queso y jitomate",
    businessName: "Tacos El Profe",
  },
  {
    id: "hot-cakes",
    productName: "Hot cakes",
    productDescription: "Tres piezas con miel y mantequilla",
    businessName: "Monchis Food",
  },
  {
    id: "milanesa-napolitana",
    productName: "Milanesa napolitana",
    productDescription: "Milanesa con jamón y queso",
    businessName: "Lonchería Sofía",
  },
  {
    id: "pastel-chocolate",
    productName: "Pastel de chocolate",
    productDescription: "Rebanada de pastel de chocolate",
    businessName: "Repostería La Dulce",
  },
  {
    id: "tacos-bistec",
    productName: "Tacos de bistec",
    productDescription: "Tres tacos de bistec con salsa",
    businessName: "Tacos El Profe",
  },
  {
    id: "pizza-napolitana",
    productName: "Pizza napolitana",
    productDescription: "Pizza individual con queso",
    businessName: "Pizzería Roma",
  },
  {
    id: "cafe-americano",
    productName: "Café americano",
    productDescription: "Café negro caliente",
    businessName: "Cafetería Sol",
  },
  {
    id: "sandwich-jamon",
    productName: "Sándwich de jamón",
    productDescription: "Pan con jamón y queso",
    businessName: "Lonchería Sofía",
  },
];

export const supportTypoCategoryNames: readonly string[] = ["postres"];

export const supportTypoCases: readonly SupportTypoCorpusCase[] = [
  {
    id: "es-missing-milanesa",
    locale: "es",
    category: "missing-letter",
    message: "milaneza",
    expectedProductId: "milanesa-napolitana",
  },
  {
    id: "es-missing-hamburguesa",
    locale: "es",
    category: "missing-letter",
    message: "hamburgueza",
    expectedProductId: "hamburguesa-clasica",
  },
  {
    id: "es-extra-chocolate",
    locale: "es",
    category: "extra-letter",
    message: "pastel de chocolatte",
    expectedProductId: "pastel-chocolate",
  },
  {
    id: "es-extra-napolitana",
    locale: "es",
    category: "extra-letter",
    message: "milanesa napolitanaa",
    expectedProductId: "milanesa-napolitana",
  },
  {
    id: "es-substituted-bistec",
    locale: "es",
    category: "substituted-letter",
    message: "tacos de bistek",
    expectedProductId: "tacos-bistec",
  },
  {
    id: "es-substituted-hotcakes",
    locale: "es",
    category: "substituted-letter",
    message: "hotkeks",
    expectedProductId: "hot-cakes",
  },
  {
    id: "es-substituted-cafe",
    locale: "es",
    category: "substituted-letter",
    message: "kafe americano",
    expectedProductId: "cafe-americano",
  },
  {
    id: "es-substituted-taco",
    locale: "es",
    category: "substituted-letter",
    message: "tako",
    expectedProductId: "tacos-bistec",
  },
  {
    id: "es-accents-jamon",
    locale: "es",
    category: "accents",
    message: "sandwich de jamon",
    expectedProductId: "sandwich-jamon",
  },
  {
    id: "es-accents-cafe",
    locale: "es",
    category: "accents",
    message: "cafe americano",
    expectedProductId: "cafe-americano",
  },
  {
    id: "es-abbreviation-que",
    locale: "es",
    category: "chat-abbreviation",
    message: "q vende hotcakes",
    expectedNormalized: "que vende hotcakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "es-abbreviation-vende",
    locale: "es",
    category: "chat-abbreviation",
    message: "bende tacos",
    expectedNormalized: "vende tacos",
    expectedProductId: "tacos-bistec",
  },
  {
    id: "es-abbreviation-ke",
    locale: "es",
    category: "chat-abbreviation",
    message: "k vende milanesas",
    expectedNormalized: "que vende milanesas",
    expectedProductId: "milanesa-napolitana",
  },
  {
    id: "es-abbreviation-chocolate",
    locale: "es",
    category: "chat-abbreviation",
    message: "q vende pastel de chokolate",
    expectedNormalized: "que vende pastel de chokolate",
    expectedProductId: "pastel-chocolate",
  },
  {
    id: "es-abbreviation-negative",
    locale: "es",
    category: "chat-abbreviation",
    message: "toy buscando pa cenar sushi",
    expectedNormalized: "estoy buscando para cenar sushi",
    expectedProductId: null,
  },
  {
    id: "es-joined-hotcakes",
    locale: "es",
    category: "joined-split",
    message: "hotcakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "es-split-hotcakes",
    locale: "es",
    category: "joined-split",
    message: "hot cakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "es-phrase-cenar-hot-cakes",
    locale: "es",
    category: "full-phrase",
    message: "hoy quiero cenar hot cakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "es-phrase-desayunar-hotcakes",
    locale: "es",
    category: "full-phrase",
    message: "mañana quiero desayunar hotcakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "es-phrase-pasteles-chocolate",
    locale: "es",
    category: "full-phrase",
    message: "donde venden pasteles de chocolatte",
    expectedProductId: "pastel-chocolate",
  },
  {
    id: "es-negative-sushi",
    locale: "es",
    category: "negative",
    message: "quiero cenar sushi",
    expectedProductId: null,
  },
  {
    id: "es-negative-fideos",
    locale: "es",
    category: "negative",
    message: "donde venden fideos",
    expectedProductId: null,
  },
  {
    id: "es-negative-torta-milanesa",
    locale: "es",
    category: "negative",
    message: "quiero una torta de milanesa",
    expectedProductId: null,
  },
  {
    id: "en-missing-milanesa",
    locale: "en",
    category: "missing-letter",
    message: "milanezza",
    expectedProductId: "milanesa-napolitana",
  },
  {
    id: "en-missing-hamburguesa",
    locale: "en",
    category: "missing-letter",
    message: "hamburger",
    expectedProductId: "hamburguesa-clasica",
  },
  {
    id: "en-extra-hamburguesa",
    locale: "en",
    category: "extra-letter",
    message: "hamburgerr",
    expectedProductId: "hamburguesa-clasica",
  },
  {
    id: "en-extra-hotcakes",
    locale: "en",
    category: "extra-letter",
    message: "hotcakess",
    expectedProductId: "hot-cakes",
  },
  {
    id: "en-substituted-hotcakes",
    locale: "en",
    category: "substituted-letter",
    message: "hotkek",
    expectedProductId: "hot-cakes",
  },
  {
    id: "en-substituted-bistec",
    locale: "en",
    category: "substituted-letter",
    message: "bistek tacos",
    expectedProductId: "tacos-bistec",
  },
  {
    id: "en-accents-jamon",
    locale: "en",
    category: "accents",
    message: "sandwich de jamon",
    expectedProductId: "sandwich-jamon",
  },
  {
    id: "en-accents-cafe",
    locale: "en",
    category: "accents",
    message: "cafe americano",
    expectedProductId: "cafe-americano",
  },
  {
    id: "en-split-hotcakes",
    locale: "en",
    category: "joined-split",
    message: "hot cakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "en-joined-hotcakes",
    locale: "en",
    category: "joined-split",
    message: "hotcakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "en-phrase-sell-hotcakes",
    locale: "en",
    category: "full-phrase",
    message: "which businesses sell hotcakes",
    expectedProductId: "hot-cakes",
  },
  {
    id: "en-phrase-sell-hamburguezas",
    locale: "en",
    category: "full-phrase",
    message: "which businesses sell hamburgezas",
    expectedProductId: "hamburguesa-clasica",
  },
  {
    id: "en-negative-sushi",
    locale: "en",
    category: "negative",
    message: "I want sushi",
    expectedProductId: null,
  },
  {
    id: "en-negative-fideos",
    locale: "en",
    category: "negative",
    message: "which businesses sell fideos",
    expectedProductId: null,
  },
];

export const supportTypoTokenChecks: readonly SupportTypoTokenCheck[] = [
  { left: "hamburgueza", right: "hamburguesa", expected: true },
  { left: "milaneza", right: "milanesa", expected: true },
  { left: "bistek", right: "bistec", expected: true },
  { left: "hotkek", right: "hotcakes", expected: true },
  { left: "tako", right: "taco", expected: true },
  { left: "kafe", right: "cafe", expected: true },
  { left: "pisa", right: "piza", expected: true },
  { left: "sala", right: "salsa", expected: false },
  { left: "torta", right: "tosta", expected: false },
  { left: "ola", right: "hola", expected: false },
  { left: "pizza", right: "piza", expected: false },
  { left: "taco", right: "pasta", expected: false },
];

export const supportTypoCorrectionChecks: readonly SupportTypoCorrectionCheck[] = [
  { input: "hamburguezas", expected: "hamburguesa" },
  { input: "hotkeks", expected: "hotcakes" },
  { input: "milaneza", expected: "milanesa" },
  { input: "bistek", expected: "bistec" },
  { input: "chocolatte", expected: "chocolate" },
  { input: "hamburger", expected: "hamburguesa" },
  { input: "hamburgerr", expected: "hamburguesa" },
  { input: "kafe", expected: "cafe" },
  { input: "sushi", expected: null },
  { input: "fideos", expected: null },
];

export const supportTypoLabelChecks: readonly SupportTypoLabelCheck[] = [
  { message: "hamburguezas", locale: "es", expectedLabel: "hamburguezas" },
  { message: "hoy quiero cenar amburguesas", locale: "es", expectedLabel: "amburguesas" },
  { message: "hamburger", locale: "en", expectedLabel: "hamburger" },
  { message: "mañana quiero desayunar hotcakes", locale: "es", expectedLabel: "hotcakes" },
  { message: "mañana quiero desayunar hotcakes", locale: "en", expectedLabel: "hotcakes" },
  { message: "hoy quiero cenar hot cakes", locale: "es", expectedLabel: "hot cakes" },
  { message: "hoy quiero cenar hot cakes", locale: "en", expectedLabel: "hot cakes" },
  { message: "hotcakes", locale: "es", expectedLabel: "hotcakes" },
];

export const supportTypoSuggestionChecks: readonly SupportTypoSuggestionCheck[] = [
  {
    id: "es-corrected-hotcakes",
    locale: "es",
    message: "hoy quiero cenar hotkeks",
    expected: [
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "hotcakes"?',
        query: "hoy quiero cenar hotcakes",
      },
    ],
  },
  {
    id: "en-corrected-hotcakes",
    locale: "en",
    message: "which businesses sell hotkek",
    expected: [
      {
        kind: "corrected_query",
        label: 'Did you mean "hotcakes"?',
        query: "which businesses sell hotcakes",
      },
    ],
  },
  {
    id: "es-nearest-product-term",
    locale: "es",
    message: "quiero una torta de milanesa",
    expected: [{ kind: "product", label: "Buscar milanesa", query: "milanesa" }],
  },
  {
    id: "es-category-term",
    locale: "es",
    message: "postres de chocolate",
    expected: [{ kind: "category", label: "Buscar postres", query: "postres" }],
  },
  {
    id: "es-negative-no-suggestions",
    locale: "es",
    message: "quiero cenar sushi",
    expected: [],
  },
  {
    id: "en-negative-no-suggestions",
    locale: "en",
    message: "which businesses sell fideos",
    expected: [],
  },
];
