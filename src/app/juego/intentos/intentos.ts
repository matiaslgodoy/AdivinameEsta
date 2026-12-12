import { Component, input } from '@angular/core';
import { Intento, PASOS } from '../reglas';

/** Los 6 casilleros de intentos de la ronda. */
@Component({
  selector: 'app-intentos',
  template: `
    <ol class="intentos">
      @for (n of PASOS; track $index) {
        @let it = intentos()[$index];
        <li [class]="it?.tipo ?? ($index === paso() ? 'actual' : '')">
          @if (it) {
            @switch (it.tipo) {
              @case ('salto') {
                ⏭
              }
              @case ('artista') {
                🟨
              }
              @case ('error') {
                ❌
              }
              @default {
                ✅
              }
            }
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
    .intentos li.salto {
      color: var(--suave);
    }
    .intentos li.error {
      border-color: var(--mal);
    }
    .intentos li.artista {
      border-color: var(--casi);
    }
    .intentos li.acierto {
      border-color: var(--ok);
    }
  `,
})
export class Intentos {
  protected readonly PASOS = PASOS;
  readonly intentos = input.required<Intento[]>();
  /** Índice del intento actual. */
  readonly paso = input.required<number>();
}
