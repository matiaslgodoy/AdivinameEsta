import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Fichitas de colores en filas, como un tablero a medio jugar, con una "Ñ" en la del medio:
 * la ilustración de Palabrita. Usa los colores de los estados (--ok, --casi, --no) y no
 * `currentColor`. Es decorativa: quien la use pone el texto accesible.
 */
@Component({
  selector: 'app-fichitas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: inline-block;
      width: 1em;
      height: 1em;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .ok {
      fill: var(--ok);
    }
    .casi {
      fill: var(--casi);
    }
    .no {
      fill: var(--no);
    }
    .vacia {
      fill: var(--casilla);
      stroke: var(--casilla-escrita);
      stroke-width: 1.5;
    }
    .letra {
      fill: none;
      stroke: var(--sobre-estado);
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  template: `
    <svg viewBox="0 0 64 64" focusable="false">
      <!-- Fila 1: un intento que no anduvo -->
      <rect class="no" x="2" y="2" width="18" height="18" rx="4" />
      <rect class="casi" x="23" y="2" width="18" height="18" rx="4" />
      <rect class="no" x="44" y="2" width="18" height="18" rx="4" />
      <!-- Fila 2: la Ñ en su lugar -->
      <rect class="casi" x="2" y="23" width="18" height="18" rx="4" />
      <rect class="ok" x="23" y="23" width="18" height="18" rx="4" />
      <rect class="ok" x="44" y="23" width="18" height="18" rx="4" />
      <path class="letra" d="M27.8 37.5V30.5L36.2 37.5V30.5M28.2 27.2Q30.1 25.2 32 27.2T35.8 27.2" />
      <!-- Fila 3: todavía sin jugar -->
      <rect class="vacia" x="2.75" y="44.75" width="16.5" height="16.5" rx="3.5" />
      <rect class="vacia" x="23.75" y="44.75" width="16.5" height="16.5" rx="3.5" />
      <rect class="vacia" x="44.75" y="44.75" width="16.5" height="16.5" rx="3.5" />
    </svg>
  `,
})
export class Fichitas {}
