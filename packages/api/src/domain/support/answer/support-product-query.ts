import {
  foldForMatch,
  termVariants,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  correctTermWithVocabulary,
  fuzzyTokenMatch,
  isLeadingLetterVariant,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export const MAX_PRODUCT_QUERY_TERMS = 8;

const STOPWORDS = new Set([
  "a",
  "abre",
  "abren",
  "abierto",
  "abierta",
  "abiertos",
  "abiertas",
  "aceptan",
  "ahora",
  "al",
  "algo",
  "algun",
  "alguna",
  "algunos",
  "algunas",
  "almorzar",
  "almuerzo",
  "alternativa",
  "alternativas",
  "antoja",
  "antojan",
  "aqui",
  "asi",
  "barato",
  "baratos",
  "barata",
  "baratas",
  "bien",
  "buscar",
  "buscando",
  "busco",
  "cancelar",
  "catalogo",
  "cena",
  "cenar",
  "cerca",
  "cercano",
  "cercanos",
  "cerrado",
  "cerrada",
  "cerrados",
  "cerradas",
  "cierra",
  "cierran",
  "comer",
  "comercio",
  "como",
  "con",
  "cuando",
  "cuanta",
  "cuantas",
  "cuanto",
  "cuantos",
  "cuenta",
  "cuentas",
  "cuesta",
  "cuestan",
  "de",
  "del",
  "desayunar",
  "desayuno",
  "dame",
  "dime",
  "direccion",
  "domicilio",
  "domingo",
  "domingos",
  "donde",
  "dos",
  "economico",
  "economica",
  "economicos",
  "economicas",
  "efectivo",
  "el",
  "ella",
  "en",
  "encontrar",
  "encuentro",
  "entrega",
  "entregas",
  "envio",
  "envios",
  "es",
  "esa",
  "ese",
  "eso",
  "esta",
  "estan",
  "estamos",
  "esten",
  "estes",
  "estoy",
  "este",
  "esto",
  "factura",
  "facturas",
  "favor",
  "friday",
  "fridays",
  "gracias",
  "gustaria",
  "gustarian",
  "hoy",
  "jueves",
  "lunes",
  "manana",
  "martes",
  "miercoles",
  "monday",
  "mondays",
  "porfa",
  "please",
  "buenas",
  "buenos",
  "hacen",
  "hay",
  "hello",
  "hey",
  "hi",
  "hola",
  "hora",
  "horario",
  "horarios",
  "horas",
  "info",
  "informacion",
  "la",
  "las",
  "le",
  "les",
  "listado",
  "lista",
  "lo",
  "los",
  "lugar",
  "lugares",
  "manejan",
  "mas",
  "me",
  "mejor",
  "menu",
  "mi",
  "mis",
  "mismo",
  "misma",
  "necesito",
  "negocio",
  "nos",
  "o",
  "opcion",
  "opciones",
  "otra",
  "otro",
  "otras",
  "otros",
  "pagar",
  "pago",
  "pagos",
  "para",
  "pero",
  "plan",
  "por",
  "porque",
  "precio",
  "prefiero",
  "producto",
  "que",
  "quien",
  "quienes",
  "quiero",
  "quisiera",
  "recibo",
  "recibos",
  "recomendacion",
  "recomendaciones",
  "recomienda",
  "recomiendame",
  "recomiendan",
  "recomiendas",
  "recomienden",
  "reembolso",
  "reembolsos",
  "sabado",
  "sabados",
  "saturday",
  "saturdays",
  "se",
  "saber",
  "servicio",
  "sin",
  "sobre",
  "son",
  "su",
  "sunday",
  "sundays",
  "suscripcion",
  "suscripciones",
  "sus",
  "tarjeta",
  "tarjetas",
  "te",
  "telefono",
  "thursday",
  "thursdays",
  "tienda",
  "tiendas",
  "tiene",
  "tienen",
  "tienes",
  "tu",
  "tuesday",
  "tuesdays",
  "tus",
  "un",
  "una",
  "unas",
  "unos",
  "vamos",
  "venda",
  "vendan",
  "vende",
  "venden",
  "vendes",
  "vendo",
  "viernes",
  "wednesday",
  "wednesdays",
  "whatsapp",
  "y",
  "ya",
  "an",
  "and",
  "any",
  "affordable",
  "are",
  "business",
  "businesses",
  "buy",
  "can",
  "close",
  "closed",
  "closes",
  "catalog",
  "cheap",
  "cheaper",
  "cheapest",
  "do",
  "does",
  "find",
  "for",
  "from",
  "get",
  "has",
  "have",
  "hour",
  "hours",
  "i",
  "in",
  "info",
  "information",
  "is",
  "list",
  "looking",
  "lower",
  "lowest",
  "me",
  "menu",
  "of",
  "now",
  "open",
  "opening",
  "opens",
  "on",
  "or",
  "place",
  "places",
  "price",
  "prices",
  "product",
  "products",
  "sell",
  "sells",
  "selling",
  "service",
  "services",
  "shop",
  "shops",
  "some",
  "store",
  "stores",
  "tell",
  "that",
  "the",
  "their",
  "they",
  "to",
  "want",
  "where",
  "which",
  "who",
  "with",
  "you",
  "your",
]);

const LISTING_AND_DATE_TERMS = new Set([
  "abr",
  "abril",
  "ago",
  "agosto",
  "apr",
  "april",
  "aug",
  "august",
  "cual",
  "cuales",
  "dec",
  "december",
  "diciembre",
  "directorio",
  "ene",
  "enero",
  "existen",
  "feb",
  "february",
  "febrero",
  "jan",
  "january",
  "jul",
  "july",
  "jun",
  "june",
  "junio",
  "julio",
  "mar",
  "march",
  "marzo",
  "may",
  "mayo",
  "nov",
  "november",
  "noviembre",
  "oct",
  "october",
  "octubre",
  "sep",
  "sept",
  "september",
  "set",
  "setiembre",
  "septiembre",
  "there",
  "toda",
  "todas",
  "todo",
  "todos",
]);

const GENERIC_PRODUCT_TERMS = new Set([
  "abogado",
  "abogados",
  "alimento",
  "alimentos",
  "antojo",
  "antojos",
  "barberia",
  "bebida",
  "bebidas",
  "comida",
  "comidas",
  "computo",
  "dentista",
  "dentistas",
  "doctor",
  "doctores",
  "electricista",
  "electricistas",
  "ferreteria",
  "floreria",
  "lavanderia",
  "mecanico",
  "mecanicos",
  "medico",
  "medicos",
  "panaderia",
  "papeleria",
  "pizzeria",
  "plomero",
  "plomeros",
  "restaurante",
  "restaurantes",
  "salud",
  "servicios",
  "taqueria",
  "taller",
  "trabajo",
  "veterinaria",
  "bakery",
  "dentist",
  "doctor",
  "drink",
  "drinks",
  "eat",
  "eating",
  "food",
  "foods",
  "hardware",
  "laundry",
  "lawyer",
  "mechanic",
  "plumber",
  "restaurant",
  "snack",
  "snacks",
  "store",
  "stores",
]);

const PRODUCT_INTENT_PATTERNS: readonly RegExp[] = [
  /\b(venda|vendan|vende|venden|vendes|vendo)\b/u,
  /\b(tiene|tienen|tienes)\b/u,
  /\b(producto|productos)\b/u,
  /\b(donde)\b.{0,24}\b(hay|venda|vendan|vende|venden|comprar|consigo)\b/u,
  /\b(que)\b.{0,24}\b(hay|venda|vendan|vende|venden)\b/u,
  /\b(busco|buscando|buscar|encontrar|encuentro)\b/u,
  /\b(lista|listado)\b/u,
  /\b(negocio|negocios|comercio|comercios|lugar|lugares)\b.{0,24}\b(con|que|venda|vendan|vende|venden)\b/u,
  /\b(business|businesses|place|places)\b.{0,24}\b(with|that|selling)\b/u,
  /\b(cuanto)\b.{0,24}\b(cuesta|cuestan)\b/u,
  /\b(buy|find|have|has|sell|sells|selling|where)\b/u,
  /\b(quiero|quieres|quiere|queremos|quieren|queria|querias|quisiera)\b/u,
  /\b(gustaria|gustarian|prefiero)\b/u,
  /\b(antoja|antojan)\b/u,
  /\b(recomiendame|recomiendas|recomienda|recomiendan|recomienden|recomendacion|recomendaciones)\b/u,
];

export type ProductQueryCategory = {
  readonly name: "dessert";
  readonly alternatives: readonly string[];
};

export type ProductQuery = {
  readonly terms: readonly string[];
  readonly categories: readonly ProductQueryCategory[];
  readonly displayTerms?: readonly string[];
};

const PRODUCT_CATEGORY_GROUPS: readonly {
  readonly keywords: readonly string[];
  readonly category: ProductQueryCategory;
}[] = [
  {
    keywords: ["postre", "postres", "dessert", "desserts"],
    category: {
      name: "dessert",
      alternatives: [
        "postre",
        "pastel",
        "tarta",
        "flan",
        "chocoflan",
        "carlota",
        "pay",
        "galleta",
        "concha",
        "helado",
        "reposteria",
        "dessert",
      ],
    },
  },
];

export const PRODUCT_CATEGORY_KEYWORDS: readonly string[] = PRODUCT_CATEGORY_GROUPS.flatMap(
  (group) => group.keywords,
);

function tokenize(text: string): string[] {
  return foldForMatch(text).match(/[a-z0-9]+/gu) ?? [];
}

function canonicalTerm(term: string): string {
  return termVariants(term).reduce((shortest, variant) =>
    variant.length < shortest.length ? variant : shortest,
  );
}

function tokenMatches(term: string, tokens: ReadonlySet<string>): boolean {
  if (tokens.has(term)) {
    return true;
  }

  for (const token of tokens) {
    if (fuzzyTokenMatch(term, token)) {
      return true;
    }
  }

  return false;
}

function categoryForToken(token: string): ProductQueryCategory | null {
  const variants = termVariants(token);

  for (const group of PRODUCT_CATEGORY_GROUPS) {
    if (
      group.keywords.some(
        (keyword) => variants.includes(keyword) || fuzzyTokenMatch(token, keyword),
      )
    ) {
      return group.category;
    }
  }

  return null;
}

export function productQuery(message: string): ProductQuery {
  const terms: string[] = [];
  const categories: ProductQueryCategory[] = [];
  const displayTerms: string[] = [];

  for (const token of tokenize(message)) {
    if (/^\d+$/u.test(token)) continue;

    const category = categoryForToken(token);

    if (category !== null) {
      if (!categories.some((existing) => existing.name === category.name)) {
        categories.push(category);
      }

      continue;
    }

    const variants = termVariants(token);

    if (variants.some((variant) => STOPWORDS.has(variant))) continue;

    if (variants.some((variant) => LISTING_AND_DATE_TERMS.has(variant))) continue;

    if (variants.some((variant) => GENERIC_PRODUCT_TERMS.has(variant))) continue;

    const term = canonicalTerm(token);

    if (term.length < 2) continue;

    if (terms.includes(term)) continue;

    const equivalentIndex = terms.findIndex((existing) => isLeadingLetterVariant(existing, term));

    if (equivalentIndex !== -1) {
      const existing = terms[equivalentIndex];

      if (existing !== undefined && term.length > existing.length) {
        terms[equivalentIndex] = term;
        displayTerms[equivalentIndex] = token;
      }

      continue;
    }

    terms.push(term);
    displayTerms.push(token);

    if (terms.length >= MAX_PRODUCT_QUERY_TERMS) break;
  }

  return { terms, categories, displayTerms };
}

const CHEAPEST_PATTERNS: readonly RegExp[] = [
  /\b(?:mas\s+)?(?:barat[oa]s?|economic[oa]s?)\b/u,
  /\b(?:cheap|cheaper|cheapest|affordable|lower\s+price|lowest\s+price)\b/u,
];

export function requestsCheapestProduct(message: string): boolean {
  const text = foldForMatch(message);

  return CHEAPEST_PATTERNS.some((pattern) => pattern.test(text));
}

export function isSpecificProductQuery(message: string): boolean {
  const query = productQuery(message);

  if (query.terms.length === 0 && query.categories.length === 0) {
    return false;
  }

  if (requestsCheapestProduct(message)) {
    return true;
  }

  const text = foldForMatch(message);

  const words = tokenize(message);
  const itemCount = query.terms.length + query.categories.length;

  if (words.length <= 2 && itemCount <= 2) {
    return true;
  }

  return PRODUCT_INTENT_PATTERNS.some((pattern) => pattern.test(text));
}

export function matchesProductQuery(text: string, query: ProductQuery): boolean {
  if (query.terms.length === 0 && query.categories.length === 0) {
    return false;
  }

  const words = tokenize(text);
  const tokens = new Set(words.flatMap(termVariants));

  for (let size = 2; size <= 3; size += 1) {
    for (let index = 0; index + size <= words.length; index += 1) {
      for (const variant of termVariants(words.slice(index, index + size).join(""))) {
        tokens.add(variant);
      }
    }
  }

  if (!query.terms.every((term) => tokenMatches(term, tokens))) {
    return false;
  }

  return query.categories.every((category) =>
    category.alternatives.some((alternative) => tokenMatches(alternative, tokens)),
  );
}

export function correctProductQuery(
  query: ProductQuery,
  vocabulary: SupportVocabulary,
): ProductQuery {
  if (vocabulary.terms.size === 0) {
    return query;
  }

  const terms: string[] = [];

  for (const term of query.terms) {
    const corrected = correctTermWithVocabulary(term, vocabulary) ?? term;

    if (!terms.includes(corrected)) {
      terms.push(corrected);
    }
  }

  return { ...query, terms };
}
