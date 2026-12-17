/**
 * Reglas de Palabrita, sin Angular: todo funciones puras (fáciles de testear).
 * Las palabras van siempre normalizadas: mayúsculas, sin tildes, con Ñ (ver `normalizarPalabra`).
 */
import { SOLO_LETRAS, normalizarPalabra } from './diccionario/normalizar';

/** Intentos por partida. */
export const INTENTOS = 6;

/**
 * Cómo quedó cada letra (mismos colores que el rock, en styles/colores.css):
 * - ok:   está y en ese lugar (verde)
 * - casi: está, pero en otro lugar (amarillo)
 * - no:   no está, o ya se marcaron todas las que hay (gris)
 */
export type EstadoLetra = 'ok' | 'casi' | 'no';

export interface LetraEvaluada {
  readonly letra: string;
  readonly estado: EstadoLetra;
}

export type IntentoEvaluado = readonly LetraEvaluada[];

/**
 * Pinta un intento contra la palabra (los dos del mismo largo). Con letras repetidas se
 * hace en dos pasadas, como Wordle: primero las verdes, y después las amarillas solo
 * mientras queden de esa letra sin marcar.
 *   palabra AGENTE, intento EEEEEE → ⬛⬛🟩⬛⬛🟩 (hay dos E y las dos están en su lugar)
 *   palabra AGENTE, intento TEMPLE → 🟨🟨⬛⬛⬛🟩
 */
export function evaluarIntento(intento: string, palabra: string): IntentoEvaluado {
  const letras = [...intento];
  const objetivo = [...palabra];
  const estados: EstadoLetra[] = letras.map(() => 'no');
  /** Cuántas de cada letra de la palabra quedan sin marcar. */
  const quedan = new Map<string, number>();

  letras.forEach((letra, i) => {
    if (letra === objetivo[i]) estados[i] = 'ok';
    else quedan.set(objetivo[i], (quedan.get(objetivo[i]) ?? 0) + 1);
  });
  letras.forEach((letra, i) => {
    const disponibles = quedan.get(letra) ?? 0;
    if (estados[i] !== 'ok' && disponibles > 0) {
      estados[i] = 'casi';
      quedan.set(letra, disponibles - 1);
    }
  });

  return letras.map((letra, i) => ({ letra, estado: estados[i] }));
}

const PRIORIDAD: Record<EstadoLetra, number> = { no: 0, casi: 1, ok: 2 };

/**
 * Color de cada tecla: el mejor que tuvo esa letra en todos los intentos
 * (verde le gana a amarillo, y amarillo a gris). Las letras no usadas no aparecen.
 */
export function estadoTeclado(intentos: readonly IntentoEvaluado[]): ReadonlyMap<string, EstadoLetra> {
  const teclas = new Map<string, EstadoLetra>();
  for (const intento of intentos) {
    for (const { letra, estado } of intento) {
      const anterior = teclas.get(letra);
      if (!anterior || PRIORIDAD[estado] > PRIORIDAD[anterior]) teclas.set(letra, estado);
    }
  }
  return teclas;
}

export type EstadoPartida = 'jugando' | 'gano' | 'perdio';

export function estadoPartida(intentos: readonly string[], palabra: string): EstadoPartida {
  if (intentos.at(-1) === palabra) return 'gano';
  return intentos.length >= INTENTOS ? 'perdio' : 'jugando';
}

/** Por qué no se puede mandar un intento (lo del diccionario se chequea aparte). */
export type ProblemaIntento = 'faltan-letras' | 'repetido';

export function problemaDelIntento(
  intento: string,
  largo: number,
  anteriores: readonly string[],
): ProblemaIntento | null {
  if (intento.length < largo) return 'faltan-letras';
  if (anteriores.includes(intento)) return 'repetido';
  return null;
}

/**
 * La letra que corresponde a una tecla del teclado físico, o null si no es una letra.
 * "a" → "A", "á" → "A", "ñ" → "Ñ", "ü" → "U", "Enter" → null.
 */
export function letraDeTecla(tecla: string): string | null {
  if ([...tecla].length !== 1) return null;
  const letra = normalizarPalabra(tecla);
  return SOLO_LETRAS.test(letra) ? letra : null;
}

const CUADRO: Record<EstadoLetra, string> = { ok: '🟩', casi: '🟨', no: '⬛' };

/**
 * Para pegar en un chat, sin spoilers (solo los colores):
 *   🔠 AdivinameEsta 17/12 — Palabrita 3/6
 *   ⬛🟨⬛⬛🟩⬛
 *   …
 * Si no la sacó: "X/6".
 */
export function textoParaCompartir(intentos: readonly IntentoEvaluado[], gano: boolean, fecha: string): string {
  const dia = `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;
  const resultado = `${gano ? intentos.length : 'X'}/${INTENTOS}`;
  const filas = intentos.map((intento) => intento.map((l) => CUADRO[l.estado]).join(''));
  return `🔠 AdivinameEsta ${dia} — Palabrita ${resultado}\n${filas.join('\n')}`;
}
