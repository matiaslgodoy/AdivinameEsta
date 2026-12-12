import { InjectionToken } from '@angular/core';
import { Tema } from '../../core/catalogo/catalogo-musical';

/**
 * De dónde salen los temas de una partida. Hoy: al azar (`ModoLibre`).
 * Más adelante: los temas del día elegidos en el backoffice.
 */
export interface ModoJuego {
  /** Se llama al empezar cada partida. */
  nuevaPartida(): void;
  /** El próximo tema a adivinar, sin repetir dentro de la partida. */
  siguienteTema(): Promise<Tema>;
}

export const MODO_JUEGO = new InjectionToken<ModoJuego>('ModoJuego');
