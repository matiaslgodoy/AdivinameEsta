import { normalizar } from '../core/util/normalize';

/** Una banda por renglón, sin vacíos ni repetidas (sin importar mayúsculas ni tildes). */
export function leerBandas(texto: string): string[] {
  const vistas = new Set<string>();
  return texto
    .split('\n')
    .map((b) => b.trim().replace(/\s+/g, ' '))
    .filter((b) => {
      const clave = normalizar(b);
      if (!clave || vistas.has(clave)) return false;
      vistas.add(clave);
      return true;
    });
}
