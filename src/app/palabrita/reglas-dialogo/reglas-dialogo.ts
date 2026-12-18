import { ChangeDetectionStrategy, Component, output, viewChild } from '@angular/core';
import { DialogoReglas } from '../../core/ui/dialogo-reglas';
import { INTENTOS } from '../reglas';

/** "¿Cómo se juega?": se abre cada vez que entra (salvo "No volver a ver esto") y con el botón "?". */
@Component({
  selector: 'app-reglas-dialogo',
  imports: [DialogoReglas],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialogo-reglas (cerrado)="cerrado.emit($event)">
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
    </app-dialogo-reglas>
  `,
  styles: `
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
  `,
})
export class ReglasDialogo {
  /** Al cerrar avisa si quedó marcado "No volver a ver esto". */
  readonly cerrado = output<boolean>();
  private readonly dialogo = viewChild.required(DialogoReglas);

  protected readonly INTENTOS = INTENTOS;

  abrir(ocultas = false): void {
    this.dialogo().abrir(ocultas);
  }
}
