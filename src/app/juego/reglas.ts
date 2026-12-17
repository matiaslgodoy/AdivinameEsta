import { Tema } from '../core/catalogo/catalogo-musical';
import { normalizar, normalizarTitulo } from '../core/util/normalize';

/** Duración (en segundos) del fragmento en cada intento. */
export const PASOS = [0.5, 1, 2, 5, 15] as const;
/** Puntos según en qué intento acertás. */
export const PUNTOS = [100, 80, 60, 40, 20] as const;
/** Temas por partida. */
export const RONDAS = 3;

export const DURACION_TOTAL = PASOS[PASOS.length - 1];
export const ULTIMO_PASO = PASOS.length - 1;

export type TipoIntento = 'salto' | 'error' | 'artista' | 'acierto';

export interface Intento {
  tipo: TipoIntento;
  texto: string;
  /** artista|título normalizados, para sacarlo de las sugerencias. */
  clave?: string;
}

export interface Resultado {
  tema: Tema;
  /** En qué paso acertó; null = no lo adivinó. */
  paso: number | null;
  puntos: number;
  /** Lo que fue probando en la ronda (para volver a verla). Falta en progresos viejos. */
  intentos?: Intento[];
}

/** Identifica un tema sin importar la versión (remaster, en vivo…): `artista|título`. */
export function claveTema(t: Tema): string {
  return clave(t.titulo, t.artista.nombre);
}

/** Igual que `claveTema`, para cuando solo se tienen los textos (ej. temas guardados en la base). */
export function clave(titulo: string, artista: string): string {
  return `${normalizar(artista)}|${normalizarTitulo(titulo)}`;
}

/** Compara lo que eligió el jugador con el tema a adivinar. */
export function evaluarIntento(elegido: Tema, objetivo: Tema): Exclude<TipoIntento, 'salto'> {
  const mismoArtista =
    elegido.artista.id === objetivo.artista.id ||
    normalizar(elegido.artista.nombre) === normalizar(objetivo.artista.nombre);
  const mismoTitulo = normalizarTitulo(elegido.titulo) === normalizarTitulo(objetivo.titulo);
  if (elegido.id === objetivo.id || (mismoArtista && mismoTitulo)) return 'acierto';
  return mismoArtista ? 'artista' : 'error';
}

/** Cuántos segundos se suman al saltar desde `paso` (0 si es el último). */
export function segundosDeSalto(paso: number): number {
  return paso < ULTIMO_PASO ? +(PASOS[paso + 1] - PASOS[paso]).toFixed(1) : 0;
}

export function resultadoDeRonda(
  tema: Tema,
  pasoAcertado: number | null,
  intentos: Intento[] = [],
): Resultado {
  return {
    tema,
    paso: pasoAcertado,
    puntos: pasoAcertado === null ? 0 : PUNTOS[pasoAcertado],
    intentos,
  };
}

/** 🟥 no salió · ⬛ intento usado · 🟩 acierto · ⬜ intento que sobró. */
export function cuadros(r: Resultado): string {
  return PASOS.map((_, i) =>
    r.paso === null ? '🟥' : i < r.paso ? '⬛' : i === r.paso ? '🟩' : '⬜',
  ).join('');
}

export function puntajeTotal(resultados: readonly Resultado[]): number {
  return resultados.reduce((total, r) => total + r.puntos, 0);
}

/** Texto para "Copiar resultado". `fecha` (`AAAA-MM-DD`) es el día de la partida. */
export function textoParaCompartir(resultados: readonly Resultado[], fecha: string): string {
  const lineas = resultados.map(cuadros);
  const maximo = RONDAS * PUNTOS[0];
  const dia = `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;
  return `🎸 AdivinameEsta ${dia} — rock nacional\n${puntajeTotal(resultados)}/${maximo}\n${lineas.join('\n')}`;
}
