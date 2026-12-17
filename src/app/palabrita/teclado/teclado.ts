import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EstadoLetra } from '../reglas';

/** Teclado en pantalla (español, con Ñ), para jugar con el mouse o en el celular. */
@Component({
  selector: 'app-teclado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="teclado" aria-label="Teclado">
      @for (fila of FILAS; track $index) {
        <div class="fila">
          @for (t of fila; track t) {
            @switch (t) {
              @case ('Enter') {
                <button type="button" class="ancha" (click)="tecla.emit('Enter')">Enviar</button>
              }
              @case ('Backspace') {
                <button type="button" class="ancha" aria-label="Borrar" (click)="tecla.emit('Backspace')">
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Z" />
                    <path d="m12 9 6 6m0-6-6 6" />
                  </svg>
                </button>
              }
              @default {
                <button
                  type="button"
                  [class]="colores().get(t) ?? ''"
                  [attr.aria-label]="t + nombre(colores().get(t))"
                  (click)="tecla.emit(t)"
                >
                  {{ t }}
                </button>
              }
            }
          }
        </div>
      }
    </div>
  `,
  styles: `
    .teclado {
      display: grid;
      gap: 8px;
      max-width: 500px;
      margin: 0 auto;
      user-select: none;
    }
    .fila {
      display: flex;
      justify-content: center;
      gap: 5px;
    }
    button {
      flex: 1 1 0;
      max-width: 44px;
      height: 54px;
      padding: 0;
      border-radius: 8px;
      background: var(--tecla);
      color: var(--sobre-tecla);
      font-size: 1.15rem;
      font-weight: 700;
      display: grid;
      place-items: center;
      touch-action: manipulation; /* sin zoom por doble toque en el celular */
    }
    .ancha {
      flex-grow: 1.6;
      max-width: 72px;
      font-size: 0.8rem;
      text-transform: uppercase;
    }
    .ancha svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .ok,
    .casi,
    .no {
      color: var(--sobre-estado);
    }
    .ok {
      background: var(--ok);
    }
    .casi {
      background: var(--casi);
    }
    .no {
      background: var(--no);
    }
  `,
})
export class Teclado {
  /** Color de cada letra ya usada. */
  readonly colores = input.required<ReadonlyMap<string, EstadoLetra>>();
  /** Letra, "Enter" o "Backspace". */
  readonly tecla = output<string>();

  protected readonly FILAS = [
    [...'QWERTYUIOP'],
    [...'ASDFGHJKLÑ'],
    ['Enter', ...'ZXCVBNM', 'Backspace'],
  ];

  protected nombre(estado: EstadoLetra | undefined): string {
    if (estado === 'ok') return ', en su lugar';
    if (estado === 'casi') return ', en otro lugar';
    if (estado === 'no') return ', no está';
    return '';
  }
}
