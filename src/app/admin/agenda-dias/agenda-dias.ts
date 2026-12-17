import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { fechaCorta } from '../../core/util/fechas';

/** Un día de la agenda, con lo que tiene cargado. */
export interface DiaDeAgenda {
  fecha: string;
  /** Lo que se ve abajo de la fecha ("2/3", "al azar", "PERRO"…). */
  detalle: string;
  /** Ya está todo elegido para ese día (se pinta de verde). */
  completo: boolean;
}

/**
 * Los próximos días en botones, más "Otra fecha" para ir más lejos. La usan las secciones
 * del backoffice (temas del día, palabra del día): cada una dice qué mostrar en cada día.
 */
@Component({
  selector: 'app-agenda-dias',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: contents;
    }
    .agenda {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(78px, 1fr));
      gap: 6px;
    }
    .dia {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      padding: 8px 4px;
      border-radius: 10px;
      background: var(--campo);
      color: var(--texto);
      border: 1px solid var(--borde);
      font-size: 0.85rem;
    }
    .dia small {
      font-size: 0.75rem;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .dia.completo small {
      color: var(--ok);
      font-weight: 700;
    }
    .dia.elegido {
      border-color: var(--acento);
      box-shadow: 0 0 0 1px var(--acento);
    }
    .otra-fecha {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--suave);
      font-size: 0.9rem;
    }
    input {
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--borde);
      background: var(--campo);
      color: var(--texto);
      color-scheme: dark;
    }
    input:focus {
      outline: none;
      border-color: var(--acento);
    }
  `,
  template: `
    <ul class="agenda" aria-label="Próximos días">
      @for (d of dias(); track d.fecha) {
        <li>
          <button
            type="button"
            class="dia"
            [class.elegido]="d.fecha === fecha()"
            [class.completo]="d.completo"
            [attr.aria-current]="d.fecha === fecha() ? 'date' : null"
            (click)="elegir.emit(d.fecha)"
          >
            <span>{{ d.fecha === hoy() ? 'hoy' : fechaCorta(d.fecha) }}</span>
            <small>{{ d.detalle }}</small>
          </button>
        </li>
      }
    </ul>

    <label class="otra-fecha">
      Otra fecha
      <input
        type="date"
        [min]="hoy()"
        [max]="maximo()"
        [value]="fecha()"
        (change)="elegir.emit(valor($event))"
      />
    </label>
  `,
})
export class AgendaDias {
  readonly dias = input.required<readonly DiaDeAgenda[]>();
  /** El día que se está editando. */
  readonly fecha = input.required<string>();
  readonly hoy = input.required<string>();
  /** Hasta qué fecha se puede elegir con "Otra fecha". */
  readonly maximo = input.required<string>();
  /** Se eligió un día (puede venir vacío si borraron la fecha del calendario). */
  readonly elegir = output<string>();

  protected readonly fechaCorta = fechaCorta;

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }
}
