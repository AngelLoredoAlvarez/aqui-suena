const DIRECTORY_OR_HOURS_PATTERNS: readonly RegExp[] = [
  /\b(abiert[oa]s?|abren|abre)\b/u,
  /\b(cerrad[oa]s?|cierran|cierra)\b/u,
  /\bhorarios?\b/u,
  /\ba que hora\b/u,
  /\bopen now\b/u,
  /\bopening hours?\b/u,
  /\bwhat time\b/u,
  /\bis it open\b/u,
  /\bwho(?:'s| is) open\b/u,
];

const APP_CONTEXT =
  /\b(app|aplicacion|soporte|support|cuenta|account|suscripcion|subscription|plan|planes|factura|invoice|pago|payment|billing)\b/u;

const BUSINESS_CONTEXT =
  /\b(negocio|negocios|comercio|comercios|tienda|local|restaurante|taqueria|pizzeria|ferreteria|dentista|medico|abogado|plomero|electricista|mecanico|veterinaria|panaderia|floreria|papeleria|lavanderia|taller|barberia|salon|business|businesses|restaurant|store|shop|dentist|doctor|lawyer|plumber|mechanic|bakery|laundry)\b/u;

function fold(message: string): string {
  return message
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function isDirectoryOrHoursQuestion(message: string): boolean {
  const text = fold(message);

  if (APP_CONTEXT.test(text) && !BUSINESS_CONTEXT.test(text)) {
    return false;
  }

  return DIRECTORY_OR_HOURS_PATTERNS.some((pattern) => pattern.test(text));
}
