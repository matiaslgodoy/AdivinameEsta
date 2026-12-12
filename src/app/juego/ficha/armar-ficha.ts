import { Artista, Tema } from '../../core/catalogo/catalogo-musical';
import { Nivel, calcularDificultad, numeroRedondo } from '../dificultad';

/** Datos que se muestran arriba del juego antes de escuchar. */
export interface Ficha {
  anio: string;
  fans: string;
  nivel: Nivel;
}

export function armarFicha(tema: Tema, artistas: readonly Artista[], fecha?: string): Ficha {
  const fans = artistas.find((a) => a.id === tema.artista.id)?.fans ?? 0;
  return {
    anio: fecha && !fecha.startsWith('0000') ? fecha.slice(0, 4) : '—',
    fans: fans ? numeroRedondo(fans) : '—',
    nivel: calcularDificultad(
      fans,
      artistas.map((a) => a.fans),
    ),
  };
}
