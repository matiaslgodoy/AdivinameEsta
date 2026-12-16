import { TemaAGuardar, TemaDelDia } from '../core/temas-del-dia/temas-del-dia';
import { sumarDias } from '../core/util/fechas';
import { RONDAS, clave } from '../juego/reglas';

/** Un tema elegido en el backoffice (guardado o recién agregado). */
export interface Eleccion extends TemaAGuardar {
  /** Tapa del disco, si se agregó desde el buscador (la base no la guarda). */
  tapa?: string;
}

export interface DiaAgenda {
  fecha: string;
  /** Cuántos temas tiene elegidos (0 = sale al azar). */
  cantidad: number;
}

/** Los próximos `dias` días desde `desde`, con cuántos temas tiene cada uno. */
export function armarAgenda(
  desde: string,
  dias: number,
  temas: readonly TemaDelDia[],
): DiaAgenda[] {
  return Array.from({ length: dias }, (_, i) => {
    const fecha = sumarDias(desde, i);
    return { fecha, cantidad: temas.filter((t) => t.fecha === fecha).length };
  });
}

/** Los temas guardados de un día, en orden. */
export function eleccionesDelDia(fecha: string, temas: readonly TemaDelDia[]): Eleccion[] {
  return temas
    .filter((t) => t.fecha === fecha)
    .sort((a, b) => a.orden - b.orden)
    .map(({ deezerTrackId, titulo, artista, anio, dificultad }) => ({
      deezerTrackId,
      titulo,
      artista,
      anio,
      dificultad,
    }));
}

/**
 * Otras fechas en las que ya salió (o va a salir) el mismo tema, en cualquier versión.
 * Sirve para no repetir temas seguido.
 */
export function otrasFechas(
  eleccion: Pick<Eleccion, 'titulo' | 'artista'>,
  fecha: string,
  temas: readonly TemaDelDia[],
): string[] {
  const buscada = clave(eleccion.titulo, eleccion.artista);
  return temas
    .filter((t) => t.fecha !== fecha && clave(t.titulo, t.artista) === buscada)
    .map((t) => t.fecha);
}

/** ¿Cambió la selección respecto de lo guardado? (temas, orden o año) */
export function hayCambios(actual: readonly Eleccion[], guardada: readonly Eleccion[]): boolean {
  return (
    actual.length !== guardada.length ||
    actual.some(
      (e, i) => e.deezerTrackId !== guardada[i].deezerTrackId || e.anio !== guardada[i].anio,
    )
  );
}

/** Mueve el elemento `i` una posición (`-1` arriba, `+1` abajo). Fuera de rango, no hace nada. */
export function mover<T>(lista: readonly T[], i: number, direccion: -1 | 1): T[] {
  const j = i + direccion;
  if (i < 0 || i >= lista.length || j < 0 || j >= lista.length) return [...lista];
  const copia = [...lista];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

/** Se puede guardar con los temas completos, o vacío para que el día salga al azar. */
export function sePuedeGuardar(elecciones: readonly Eleccion[]): boolean {
  return elecciones.length === RONDAS || elecciones.length === 0;
}
