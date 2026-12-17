/**
 * Lleva una palabra a la forma del diccionario: mayúsculas, sin tildes ni diéresis, pero
 * con Ñ ("Pingüino" → "PINGUINO", "año" → "AÑO").
 * También la usa `scripts/generar-diccionario.mjs` (Node la importa sacando los tipos),
 * así que solo puede tener TypeScript "borrable": nada de enums ni imports de Angular.
 */
export function normalizarPalabra(texto: string): string {
  return texto
    .trim()
    .toUpperCase()
    .replace(/Ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0001/g, 'Ñ');
}

/** Solo letras de la A a la Z y la Ñ. */
export const SOLO_LETRAS = /^[A-ZÑ]+$/;
