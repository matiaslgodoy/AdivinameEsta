import { Component, input, output } from '@angular/core';
import { DURACION_TOTAL, PASOS } from '../reglas';
import { SegundosPipe } from '../segundos.pipe';

/** Barra con los fragmentos desbloqueados y botón de play/pausa. */
@Component({
  selector: 'app-reproductor',
  imports: [SegundosPipe],
  template: `
    <div class="barra">
      <div class="barra-desbloqueada" [style.width.%]="(segundos() / DURACION_TOTAL) * 100"></div>
      <div class="barra-sonando" [style.width.%]="(posicion() / DURACION_TOTAL) * 100"></div>
      @for (n of PASOS; track $index) {
        <i class="marca" [style.left.%]="(n / DURACION_TOTAL) * 100"></i>
      }
    </div>

    <div class="controles">
      <button
        class="play"
        (click)="playPausa.emit()"
        [attr.aria-label]="sonando() ? 'Pausa' : 'Escuchar'"
      >
        {{ sonando() ? '❚❚' : '▶' }}
      </button>
      <span class="dur">{{ segundos() | segundos }}</span>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .barra {
      position: relative;
      height: 12px;
      background: var(--barra);
      border-radius: 6px;
      overflow: hidden;
    }
    .barra-desbloqueada {
      position: absolute;
      inset: 0 auto 0 0;
      background: var(--barra-desbloqueada);
    }
    .barra-sonando {
      position: absolute;
      inset: 0 auto 0 0;
      background: var(--acento);
    }
    .marca {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--fondo);
    }
    .controles {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .play {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: var(--acento);
      color: var(--sobre-acento);
      font-size: 1.5rem;
      padding: 0;
    }
    .dur {
      color: var(--suave);
      min-width: 50px;
    }
  `,
})
export class Reproductor {
  protected readonly PASOS = PASOS;
  protected readonly DURACION_TOTAL = DURACION_TOTAL;

  /** Segundos desbloqueados en este intento. */
  readonly segundos = input.required<number>();
  /** Segundo que está sonando ahora. */
  readonly posicion = input.required<number>();
  readonly sonando = input.required<boolean>();
  readonly playPausa = output<void>();
}
