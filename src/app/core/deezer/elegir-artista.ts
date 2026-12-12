import { normalizar } from '../util/normalize';
import { DeezerArtist } from './deezer-tipos';

/** "Los Enanitos Verdes" → "enanitos verdes". */
function nombreBase(nombre: string): string {
  return normalizar(nombre).replace(/^(?:los|las|la|el)\s+/, '');
}

/**
 * De los resultados de `search/artist`, el que corresponde a la banda buscada.
 *
 * Deezer suele tener perfiles duplicados o vacíos con el nombre exacto
 * ("Enanitos Verdes" con 0 fans, mientras el real es "Los Enanitos Verdes"),
 * así que entre los que coinciden (sin contar el artículo) gana el de más fans.
 */
export function elegirArtista(
  buscado: string,
  resultados: readonly DeezerArtist[],
): DeezerArtist | null {
  const base = nombreBase(buscado);
  const coincidentes = resultados.filter((a) => nombreBase(a.name) === base);
  if (!coincidentes.length) return resultados[0] ?? null;
  return coincidentes.reduce((mejor, a) => ((a.nb_fan ?? 0) > (mejor.nb_fan ?? 0) ? a : mejor));
}
