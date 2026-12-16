import { Artista, Tema } from '../../core/catalogo/catalogo-musical';

/** Entre cuántos de los temas más populares de la banda se elige (si no, es imposible). */
export const TOP_POR_BANDA = 25;

/**
 * Números "al azar" entre 0 y 1 que dependen solo de la fecha: el mismo día da la misma
 * secuencia en cualquier navegador. (mulberry32 con un hash FNV-1a de la fecha.)
 */
export function azarDelDia(fecha: string): () => number {
  let semilla = 2166136261;
  for (let i = 0; i < fecha.length; i++) {
    semilla = Math.imul(semilla ^ fecha.charCodeAt(i), 16777619);
  }
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Temas para un día sin selección del admin: cada uno de una banda distinta, elegidos con
 * `azarDelDia`. Se ordena todo por id antes de sortear para no depender del orden en que
 * llegó el catálogo: con el mismo catálogo, todos los jugadores reciben los mismos temas.
 */
export function elegirAlAzarDelDia(
  fecha: string,
  artistas: readonly Artista[],
  temasDe: (artistaId: number) => readonly Tema[],
  cantidad: number,
): Tema[] {
  const azar = azarDelDia(fecha);
  const bandas = [...artistas].sort((a, b) => a.id - b.id);
  const elegidos: Tema[] = [];
  while (elegidos.length < cantidad && bandas.length) {
    const [banda] = bandas.splice(Math.floor(azar() * bandas.length), 1);
    const candidatos = temasDe(banda.id)
      .slice(0, TOP_POR_BANDA)
      .sort((a, b) => a.id - b.id); // slice ya devolvió una copia
    if (candidatos.length) elegidos.push(candidatos[Math.floor(azar() * candidatos.length)]);
  }
  return elegidos;
}
