import { ChangeDetectionStrategy, Component, ElementRef, output, signal, viewChild } from '@angular/core';
import { INTENTOS } from '../reglas';

/** "¿Cómo se juega?": se abre cada vez que entra (salvo "No volver a ver esto") y con el botón "?". */
@Component({
  selector: 'app-reglas-dialogo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialogo aria-labelledby="titulo-reglas" (click)="alClickEnDialogo($event)" (close)="cerrado.emit(noVolverAVer())">
      <header>
        <h2 id="titulo-reglas">¿Cómo se juega?</h2>
        <button type="button" class="cerrar" aria-label="Cerrar" (click)="dialogo.close()">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div class="cuerpo">
        <p>
          Adiviná la palabra del día en <strong>{{ INTENTOS }} intentos</strong>. Escribí una palabra
          y las letras te muestran qué tan cerca estás.
        </p>

        <div class="ejemplo" aria-hidden="true">
          <span class="ok">M</span><span class="no">A</span><span class="casi">T</span
          ><span class="no">E</span><span class="no">S</span>
        </div>

        <ul class="referencias">
          <li><span class="ok">M</span> Está en la palabra y en ese lugar</li>
          <li><span class="casi">T</span> Está en la palabra, pero en otro lugar</li>
          <li><span class="no">A</span> No está en la palabra</li>
        </ul>

        <p class="aclaracion">
          Tiene que ser una palabra que exista. Sin tildes (la Ñ sí vale). Hay una palabra por día,
          la misma para todos.
        </p>

        <button type="button" class="primario" (click)="dialogo.close()">¡A jugar!</button>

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
    p {
      margin: 0;
    }
    .ejemplo {
      display: flex;
      justify-content: center;
      gap: 6px;
      padding: 14px;
      border-radius: 12px;
      background: var(--campo);
    }
    .ejemplo span,
    .referencias span {
      display: inline-grid;
      place-items: center;
      border-radius: 8px;
      font-weight: 800;
      color: var(--sobre-estado);
    }
    .ejemplo span {
      width: 48px;
      height: 48px;
      font-size: 1.5rem;
    }
    .referencias {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 10px;
      text-align: left;
    }
    .referencias li {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .referencias span {
      flex: none;
      width: 34px;
      height: 34px;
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
    .aclaracion {
      color: var(--suave);
      font-size: 0.9rem;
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
export class ReglasDialogo {
  /** Al cerrar avisa si quedó marcado "No volver a ver esto". */
  readonly cerrado = output<boolean>();
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly INTENTOS = INTENTOS;
  protected readonly noVolverAVer = signal(false);

  /** `ocultas`: si ya había elegido no verlas (para que la casilla arranque marcada y la pueda destildar). */
  abrir(ocultas = false): void {
    this.noVolverAVer.set(ocultas);
    this.dialogo().nativeElement.showModal();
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
