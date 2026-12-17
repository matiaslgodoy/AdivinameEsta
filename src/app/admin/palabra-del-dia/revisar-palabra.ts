import { normalizarPalabra, SOLO_LETRAS } from '../../palabrita/diccionario/normalizar';
import type { PalabraGuardada } from '../../palabrita/palabra-del-dia';

/** Largos que acepta el juego (y la base: `^[A-ZÑ]{5,6}$`). */
export const LARGO_MINIMO = 5;
export const LARGO_MAXIMO = 6;

export interface PalabraRevisada {
  /** Como la guarda la base: mayúsculas, sin tildes, con Ñ. */
  palabra: string;
  /** Por qué no se puede guardar, o null si está bien (o si está vacía). */
  error: string | null;
}

/** Normaliza lo que escribió el admin y dice si se puede usar. */
export function revisarPalabra(texto: string): PalabraRevisada {
  const palabra = normalizarPalabra(texto);
  if (!palabra) return { palabra, error: null };
  if (!SOLO_LETRAS.test(palabra)) {
    return { palabra, error: 'Solo letras: nada de espacios, números ni signos.' };
  }
  if (palabra.length < LARGO_MINIMO || palabra.length > LARGO_MAXIMO) {
    return {
      palabra,
      error: `Tiene que tener ${LARGO_MINIMO} o ${LARGO_MAXIMO} letras (tiene ${palabra.length}).`,
    };
  }
  return { palabra, error: null };
}

/** Los otros días en los que ya salió (o va a salir) la misma palabra. */
export function otrosDias(
  palabra: string,
  fecha: string,
  guardadas: readonly PalabraGuardada[],
): string[] {
  return guardadas.filter((g) => g.palabra === palabra && g.fecha !== fecha).map((g) => g.fecha);
}
