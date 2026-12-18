import { ChangeDetectionStrategy, Component, ElementRef, input, output, signal, viewChild } from '@angular/core';

/**
 * Armazón del "¿Cómo se juega?" de cada juego: diálogo modal con título, botón de cerrar,
 * el contenido que pone cada juego, el botón principal y la casilla "No volver a ver esto".
 * Recordar esa casilla le toca a cada juego (solo en el navegador).
 */
@Component({
  selector: 'app-dialogo-reglas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialogo
      aria-labelledby="titulo-reglas"
      (click)="alClickEnDialogo($event)"
      (close)="cerrado.emit(noVolverAVer())"
    >
      <header>
        <h2 id="titulo-reglas">{{ titulo() }}</h2>
        <button type="button" class="cerrar" aria-label="Cerrar" (click)="dialogo.close()">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div class="cuerpo">
        <ng-content />

        <button type="button" class="primario" (click)="dialogo.close()">{{ boton() }}</button>

        <label class="no-volver">
          <input type="checkbox" [checked]="noVolverAVer()" (change)="noVolverAVer.set(casilla.checked)" #casilla />
          No volver a ver esto
        </label>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(420px, calc(100vw - 24px));
      max-height: calc(100dvh - 24px);
      padding: 0;
      overflow: auto;
      border: 1px solid var(--borde);
      border-radius: 18px;
      background: var(--menu);
      color: var(--texto);
      box-shadow: var(--superficie-sombra);
    }
    dialog::backdrop {
      background: var(--velo);
      backdrop-filter: blur(2px);
    }
    header {
      position: relative;
      padding: 16px 48px;
      background: var(--acento);
      color: var(--sobre-acento);
      text-align: center;
    }
    h2 {
      margin: 0;
      font-size: 1.35rem;
    }
    .cerrar {
      position: absolute;
      top: 50%;
      right: 8px;
      translate: 0 -50%;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      padding: 0;
      background: transparent;
      color: inherit;
    }
    .cerrar svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
    }
    .cuerpo {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 18px 22px 22px;
      text-align: center;
    }
    .primario {
      align-self: center;
    }
    .no-volver {
      display: inline-flex;
      align-self: center;
      align-items: center;
      gap: 8px;
      color: var(--suave);
      font-size: 0.9rem;
      cursor: pointer;
    }
    .no-volver input {
      width: 18px;
      height: 18px;
      margin: 0;
      accent-color: var(--acento);
      cursor: pointer;
    }
  `,
})
export class DialogoReglas {
  readonly titulo = input('¿Cómo se juega?');
  readonly boton = input('¡A jugar!');
  /** Al cerrar avisa si quedó marcado "No volver a ver esto". */
  readonly cerrado = output<boolean>();
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly noVolverAVer = signal(false);

  /** `ocultas`: si ya había elegido no verlas (la casilla arranca marcada y la puede destildar). */
  abrir(ocultas = false): void {
    this.noVolverAVer.set(ocultas);
    const dialogo = this.dialogo().nativeElement;
    if (!dialogo.open) dialogo.showModal();
  }

  /** Un click en el fondo oscuro (fuera de la caja) cierra el diálogo. */
  protected alClickEnDialogo(ev: MouseEvent): void {
    const dialogo = this.dialogo().nativeElement;
    if (ev.target !== dialogo) return;
    const caja = dialogo.getBoundingClientRect();
    const adentro =
      ev.clientX >= caja.left && ev.clientX <= caja.right && ev.clientY >= caja.top && ev.clientY <= caja.bottom;
    if (!adentro) dialogo.close();
  }
}
