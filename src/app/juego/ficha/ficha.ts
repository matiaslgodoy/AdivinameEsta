import { Component, input } from '@angular/core';
import { Ficha as DatosFicha } from './armar-ficha';

/** Año, fans y dificultad del tema que se está jugando. */
@Component({
  selector: 'app-ficha',
  template: `
    <section class="ficha">
      <div>
        <span>Lanzado en</span>
        <strong>{{ ficha().anio }}</strong>
      </div>
      <div>
        <span>Fans de la banda</span>
        <strong>{{ ficha().fans }}</strong>
      </div>
      <div>
        <span>Dificultad</span>
        <strong [style.color]="ficha().nivel.color">
          {{ ficha().nivel.nombre }} (par {{ ficha().nivel.par }})
        </strong>
      </div>
    </section>
  `,
  styles: `
    .ficha {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      background: #241d33;
      border: 1px solid #3a2f4d;
      border-radius: 14px;
      padding: 10px 12px;
      margin-bottom: 14px;
      text-align: center;
    }
    .ficha div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .ficha span {
      color: var(--suave);
      font-size: 0.8rem;
    }
    .ficha strong {
      font-size: 0.95rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `,
})
export class Ficha {
  readonly ficha = input.required<DatosFicha>();
}
