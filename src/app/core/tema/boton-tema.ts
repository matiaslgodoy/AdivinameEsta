import { Component, computed, inject } from '@angular/core';
import { TemaService } from './tema.service';

/** Botón fijo arriba a la derecha para pasar de modo oscuro a claro y viceversa. */
@Component({
  selector: 'app-boton-tema',
  template: `
    <button
      type="button"
      class="secundario"
      [attr.aria-label]="etiqueta()"
      [title]="etiqueta()"
      (click)="tema.alternar()"
    >
      {{ tema.tema() === 'oscuro' ? '☀️' : '🌙' }}
    </button>
  `,
  styles: `
    :host {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 20;
    }
    button {
      width: 42px;
      height: 42px;
      padding: 0;
      font-size: 1.2rem;
      line-height: 1;
      background: var(--tarjeta);
      -webkit-backdrop-filter: var(--superficie-filtro);
      backdrop-filter: var(--superficie-filtro);
      box-shadow: var(--superficie-sombra);
    }
  `,
})
export class BotonTema {
  protected readonly tema = inject(TemaService);
  protected readonly etiqueta = computed(() =>
    this.tema.tema() === 'oscuro' ? 'Pasar a modo claro' : 'Pasar a modo oscuro',
  );
}
