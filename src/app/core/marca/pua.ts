import { ChangeDetectionStrategy, Component } from '@angular/core';

let siguiente = 0;

/**
 * Púa de guitarra con un "?" calado: la ilustración del juego de rock nacional. Toma el color
 * de `color` (currentColor). Es decorativa: quien la use pone el texto accesible.
 */
@Component({
  selector: 'app-pua',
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
  `,
  template: `
    <svg viewBox="0 0 64 64" focusable="false">
      <defs>
        <mask [attr.id]="idHueco">
          <rect width="64" height="64" fill="#fff" />
          <path
            d="M25 22.5a7 7 0 1 1 10 6.3c-2 .9-3 2.3-3 4.4v1.3"
            fill="none"
            stroke="#000"
            stroke-width="5"
            stroke-linecap="round"
          />
          <circle cx="32" cy="42.5" r="3" fill="#000" />
        </mask>
      </defs>
      <path
        [attr.mask]="'url(#' + idHueco + ')'"
        fill="currentColor"
        d="M32 4C47 4 58 10 58 22C58 36 44 51 32 61C20 51 6 36 6 22C6 10 17 4 32 4Z"
      />
    </svg>
  `,
})
export class Pua {
  protected readonly idHueco = `pua-hueco-${++siguiente}`;
}
