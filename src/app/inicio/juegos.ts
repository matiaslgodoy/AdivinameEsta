import { Type } from '@angular/core';
import { Fichitas } from '../core/marca/fichitas';
import { Pua } from '../core/marca/pua';

/** Un juego de la portada: para sumar uno nuevo alcanza con agregarlo a `JUEGOS` y a las rutas. */
export interface JuegoDisponible {
  /** Ruta del juego (sin "/"). */
  ruta: string;
  titulo: string;
  /** Una línea que cuenta de qué va. */
  bajada: string;
  /** Componente decorativo que va en la tarjeta (puede tomar el acento de `color`). */
  ilustracion: Type<unknown>;
}

export const RUTA_ROCK_NACIONAL = 'rock-nacional';
export const RUTA_PALABRITA = 'palabrita';

export const JUEGOS: readonly JuegoDisponible[] = [
  {
    ruta: RUTA_ROCK_NACIONAL,
    titulo: 'Rock nacional',
    bajada: 'Adiviná el tema escuchando un pedacito',
    ilustracion: Pua,
  },
  {
    ruta: RUTA_PALABRITA,
    titulo: 'Palabrita',
    bajada: 'Adiviná la palabra del día en 6 intentos',
    ilustracion: Fichitas,
  },
];
