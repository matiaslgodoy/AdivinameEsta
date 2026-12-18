import { Artista, Tema } from '../../core/catalogo/catalogo-musical';
import { Nivel, calcularDificultad, numeroRedondo } from '../dificultad';

/** Datos que se muestran arriba del juego antes de escuchar. */
export interface Ficha {
  anio: string;
  /** null mientras carga el catálogo (de ahí salen los fans). */
  fans: string | null;
  /** null mientras carga el catálogo (se compara con las otras bandas). */
  nivel: Nivel | null;
}

export function armarFicha(tema: Tema, artistas: readonly Artista[], fecha?: string): Ficha {
  const anio = fecha && !fecha.startsWith('0000') ? fecha.slice(0, 4) : '—';
  if (!artistas.length) return { anio, fans: null, nivel: null };
  const fans = artistas.find((a) => a.id === tema.artista.id)?.fans ?? 0;
  return {
    anio,
    fans: fans ? numeroRedondo(fans) : '—',
    nivel: calcularDificultad(
      fans,
      artistas.map((a) => a.fans),
    ),
  };
}
