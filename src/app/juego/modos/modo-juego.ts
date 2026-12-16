import { InjectionToken } from '@angular/core';
import { Tema } from '../../core/catalogo/catalogo-musical';

/** El tema de una ronda y, si el admin lo corrigió en el backoffice, su año. */
export interface TemaDeRonda {
  tema: Tema;
  /** Año cargado a mano; si no hay, la ficha usa el que da Deezer. */
  anio?: number | null;
}

/** De dónde salen los temas de una partida. Hoy: los temas del día (`ModoDiario`). */
export interface ModoJuego {
  /** Deja listos los temas de la partida de `fecha` (`AAAA-MM-DD`). */
  prepararPartida(fecha: string): Promise<void>;
  /** El tema de la ronda `i` (empieza en 0). Siempre el mismo para la misma fecha. */
  temaDeRonda(i: number): Promise<TemaDeRonda>;
}

export const MODO_JUEGO = new InjectionToken<ModoJuego>('ModoJuego');
