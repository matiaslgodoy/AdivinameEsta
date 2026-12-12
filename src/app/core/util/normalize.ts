/**
 * Palabras que marcan una versión del tema y no son parte del título
 * ("Remasterizado 2007", "En Vivo", "MTV Unplugged", "Album Version"…).
 * Van sin tildes: se comparan contra el texto normalizado.
 */
const VERSION = String.raw`(?:remasterizad[oa]|remastered|remaster|en vivo|live|mtv unplugged|unplugged|acustico|album version|me veras volver gira|en directo)`;

/** La versión al final del título, sin paréntesis: "Persiana Americana Remasterizado 2007". */
const SUFIJO_VERSION = new RegExp(String.raw`\s${VERSION}(?:\s.*)?$`);

/** Paréntesis o corchetes que hablan de la versión: "(En Vivo Luna Park)", "[Live]". */
const PARENTESIS_VERSION =
  /\s*[([][^)\]]*(?:remaster|vivo|live|version|versión|unplugged|ac[uú]stic|directo|sinf[oó]nico|bonus track)[^)\]]*(?:[)\]]|$)/gi;

/** Normaliza títulos para comparar: sin tildes, sin paréntesis, sin versiones. */
export function normalizarTitulo(t: string): string {
  const sinParentesis = t
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/[([].*$/, ' ') // paréntesis sin cerrar: "Pronta Entrega (En Vivo"
    .replace(/\s+-\s+.*$/, ' ');
  return normalizar(sinParentesis).replace(SUFIJO_VERSION, '').trim();
}

/**
 * Título para mostrar: saca las marcas de versión pero respeta el resto
 * ("Lo Que Sangra (La Cúpula) Remasterizado 2007" → "Lo Que Sangra (La Cúpula)").
 */
export function limpiarTitulo(t: string): string {
  const sinParentesis = t.replace(PARENTESIS_VERSION, '').trim();
  // Busca el sufijo sobre una copia sin tildes y corta el original en la misma posición.
  const plano = sinTildes(sinParentesis).toLowerCase();
  const sufijo = new RegExp(String.raw`\s+${VERSION}\b.*$`).exec(plano);
  const limpio = sufijo ? sinParentesis.slice(0, sufijo.index) : sinParentesis;
  return limpio.trim() || t.trim();
}

export function normalizar(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Saca tildes letra por letra, así cada posición coincide con la del texto original. */
function sinTildes(t: string): string {
  return t
    .split('')
    .map((c) => c.normalize('NFD')[0])
    .join('');
}
