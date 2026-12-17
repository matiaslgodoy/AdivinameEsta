import { ChangeDetectionStrategy, Component } from '@angular/core';

let siguiente = 0;

/**
 * El mate con el "?" calado: la marca de AdivinameEsta. Toma el color de `color` (currentColor),
 * así sirve en celeste sobre oscuro o en cualquier otro tono. Es decorativo: quien lo use pone
 * el texto accesible.
 */
@Component({
  selector: 'app-mate',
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
            d="M24.5 37.5a5.75 5.75 0 1 1 8 5.3c-1.5.65-2.25 1.7-2.25 3.3v.65"
            fill="none"
            stroke="#000"
            stroke-width="4"
            stroke-linecap="round"
          />
          <circle cx="30.25" cy="52.6" r="2.4" fill="#000" />
        </mask>
      </defs>
      <g transform="translate(2 0)">
        <g [attr.mask]="'url(#' + idHueco + ')'" fill="currentColor">
          <path
            d="M33.5 21.5 45 5.5 49.3 3.5"
            fill="none"
            stroke="currentColor"
            stroke-width="3.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <rect x="13" y="19" width="34" height="7" rx="3.5" />
          <path d="M16 24H44C50 30 54 37 54 44C54 52.5 46 58.5 30 58.5C14 58.5 6 52.5 6 44C6 37 10 30 16 24Z" />
          <rect x="22" y="56" width="16" height="5" rx="1.5" />
        </g>
      </g>
    </svg>
  `,
})
export class Mate {
  protected readonly idHueco = `mate-hueco-${++siguiente}`;
}
