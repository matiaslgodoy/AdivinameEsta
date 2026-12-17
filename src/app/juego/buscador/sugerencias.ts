import { Tema } from '../../core/catalogo/catalogo-musical';
import { normalizar, normalizarTitulo } from '../../core/util/normalize';
import { claveTema } from '../reglas';

/** Tema del catálogo con los textos ya normalizados para buscar rápido. */
export interface Opcion {
  tema: Tema;
  clave: string;
  titulo: string;
  /** título + artista normalizados. */
  texto: string;
}

/** Arma las opciones del buscador: una por tema (la versión más popular de cada uno). */
export function armarOpciones(temas: readonly Tema[]): Opcion[] {
  const porClave = new Map<string, Tema>();
  for (const t of temas) {
    const clave = claveTema(t);
    const previo = porClave.get(clave);
    if (!previo || t.popularidad > previo.popularidad) porClave.set(clave, t);
  }
  return [...porClave.entries()].map(([clave, tema]) => ({
    tema,
    clave,
    titulo: normalizarTitulo(tema.titulo),
    texto: `${normalizarTitulo(tema.titulo)} ${normalizar(tema.artista.nombre)}`,
  }));
}

/**
 * Temas que coinciden con la consulta (todas las palabras), sin los ya probados.
 * Primero los que empiezan con la consulta, después los que la contienen en el título,
 * y dentro de cada grupo, los más populares.
 */
export function buscarSugerencias(
  opciones: readonly Opcion[],
  consulta: string,
  excluidas: ReadonlySet<string>,
  maximo = Infinity,
): Tema[] {
  const q = normalizar(consulta);
  if (q.length < 2) return [];
  const palabras = q.split(' ');
  return opciones
    .filter((o) => !excluidas.has(o.clave) && palabras.every((p) => o.texto.includes(p)))
    .map((o) => ({ o, orden: o.titulo.startsWith(q) ? 0 : o.titulo.includes(q) ? 1 : 2 }))
    .sort((x, y) => x.orden - y.orden || y.o.tema.popularidad - x.o.tema.popularidad)
    .slice(0, maximo)
    .map((x) => x.o.tema);
}
