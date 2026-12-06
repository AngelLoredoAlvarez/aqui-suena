import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-business-profile-intent";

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
  "alternativa",
  "alternativas",
  "aqui",
  "asi",
  "barato",
  "baratos",
  "bien",
  "buscar",
  "buscando",
  "busco",
  "catalogo",
  "cerca",
  "cercano",
  "cercanos",
  "cerrado",
  "cerrada",
  "cerrados",
  "cerradas",
  "cierra",
  "cierran",
  "comercio",
  "como",
  "con",
  "cuando",
  "cuanta",
  "cuantas",
  "cuanto",
  "cuantos",
  "cuesta",
  "cuestan",
  "de",
  "del",
  "dame",
  "dime",
  "direccion",
  "domicilio",
  "donde",
  "dos",
  "economico",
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
  "este",
  "esto",
  "favor",
  "gracias",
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
  "recomienda",
  "recomiendan",
  "se",
  "saber",
  "servicio",
  "sin",
  "sobre",
  "son",
  "su",
  "suscripcion",
  "suscripciones",
  "sus",
  "tarjeta",
  "tarjetas",
  "te",
  "telefono",
  "tienda",
  "tiendas",
  "tiene",
  "tienen",
  "tienes",
  "tu",
  "tus",
  "un",
  "una",
  "unas",
  "unos",
  "venda",
  "vendan",
  "vende",
  "venden",
  "vendes",
  "vendo",
  "whatsapp",
  "y",
  "ya",
  "an",
  "and",
  "any",
  "are",
  "business",
  "businesses",
  "buy",
  "can",
  "catalog",
  "do",
  "does",
  "find",
  "for",
  "from",
  "get",
  "has",
  "have",
  "i",
  "in",
  "info",
  "information",
  "is",
  "list",
  "looking",
  "me",
  "menu",
  "of",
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
  "postre",
  "postres",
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
  "dessert",
  "desserts",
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
];

function tokenize(text: string): string[] {
  return foldForMatch(text).match(/[a-z0-9]+/gu) ?? [];
}

function termVariants(term: string): string[] {
  const variants = new Set<string>([term]);

  if (term.length > 3 && term.endsWith("s")) {
    variants.add(term.slice(0, -1));
  }

  if (term.length > 4 && term.endsWith("es")) {
    variants.add(term.slice(0, -2));
  }

  return [...variants];
}

function canonicalTerm(term: string): string {
  return termVariants(term).reduce((shortest, variant) =>
    variant.length < shortest.length ? variant : shortest,
  );
}

export function productQueryTerms(message: string): string[] {
  const terms: string[] = [];

  for (const token of tokenize(message)) {
    const variants = termVariants(token);

    if (variants.some((variant) => STOPWORDS.has(variant))) continue;

    if (variants.some((variant) => GENERIC_PRODUCT_TERMS.has(variant))) continue;

    const term = canonicalTerm(token);

    if (term.length < 2) continue;

    if (terms.includes(term)) continue;

    terms.push(term);

    if (terms.length >= MAX_PRODUCT_QUERY_TERMS) break;
  }

  return terms;
}

export function isSpecificProductQuery(message: string): boolean {
  const terms = productQueryTerms(message);

  if (terms.length === 0) {
    return false;
  }

  const text = foldForMatch(message);

  const words = tokenize(message);

  if (words.length <= 2 && terms.length <= 2) {
    return true;
  }

  return PRODUCT_INTENT_PATTERNS.some((pattern) => pattern.test(text));
}

export function matchesProductTerms(text: string, terms: readonly string[]): boolean {
  if (terms.length === 0) {
    return false;
  }

  const tokens = new Set(tokenize(text).flatMap(termVariants));

  return terms.every((term) => tokens.has(term));
}
