import { Component, input } from '@angular/core';
import { Intento, PASOS, TipoIntento } from '../reglas';

const ETIQUETA: Record<TipoIntento, string> = {
  salto: 'Pasado',
  error: 'Incorrecto',
  artista: 'Banda correcta, tema incorrecto',
  acierto: 'Correcto',
};

/** Los 6 casilleros de intentos de la ronda. */
@Component({
  selector: 'app-intentos',
  template: `
    <ol class="intentos">
      @for (n of PASOS; track $index) {
        @let it = intentos()[$index];
        <li [class]="it?.tipo ?? ($index === paso() ? 'actual' : '')">
          @if (it) {
            <span class="oculto">{{ ETIQUETA[it.tipo] }}:</span>
            {{ it.texto }}
          } @else if ($index === paso()) {
            ▶ Intento {{ $index + 1 }}
          }
        </li>
      }
    </ol>
  `,
  styles: `
    .intentos {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .intentos li {
      min-height: 38px;
      border: 1px solid var(--borde);
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 0.9rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .intentos li.actual {
      border-color: var(--acento);
      color: var(--acento);
    }
    .intentos li.salto,
    .intentos li.error,
    .intentos li.artista,
    .intentos li.acierto {
      border-color: transparent;
      text-align: center;
      font-weight: 600;
    }
    .intentos li.salto {
      background: var(--intento-pasar);
      color: var(--sobre-intento-pasar);
    }
    .intentos li.error {
      background: var(--intento-error);
      color: var(--sobre-intento-error);
    }
    .intentos li.artista {
      background: var(--intento-artista);
      color: var(--sobre-intento-artista);
    }
    .intentos li.acierto {
      background: var(--intento-acierto);
      color: var(--sobre-intento-acierto);
    }
    /* Solo para lectores de pantalla: el color no es la única pista */
    .oculto {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
})
export class Intentos {
  protected readonly PASOS = PASOS;
  protected readonly ETIQUETA = ETIQUETA;
  readonly intentos = input.required<Intento[]>();
  /** Índice del intento actual. */
  readonly paso = input.required<number>();
}
