import { Component, computed, input, output } from '@angular/core';
import { RONDAS, Resultado } from '../reglas';

interface Pestana {
  /** Ronda (0, 1, 2) o null para la pestaña "Resumen". */
  ronda: number | null;
  texto: string;
  activa: boolean;
  habilitada: boolean;
  /** Cómo le fue, para el puntito de color (solo en las ya jugadas). */
  estado: 'ok' | 'mal' | null;
}

/**
 * Pestañas "Canción 1 · 2 · 3" para volver a mirar las canciones que ya jugó.
 * `seleccionada` null = la canción en juego (o el resumen, si terminó la partida).
 */
@Component({
  selector: 'app-pestanas',
  template: `
    <nav class="pestanas" role="tablist" aria-label="Canciones de hoy">
      @for (p of pestanas(); track p.texto) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="p.activa"
          [class.activa]="p.activa"
          [disabled]="!p.habilitada"
          (click)="seleccionar.emit(p.ronda === enCurso() ? null : p.ronda)"
        >
          @if (p.estado) {
            <span class="punto" [class]="p.estado" aria-hidden="true"></span>
          }
          {{ p.texto }}
        </button>
      }
    </nav>
  `,
  styles: `
    .pestanas {
      display: flex;
      gap: 4px;
      padding: 4px;
      margin-bottom: 14px;
      border: 1px solid var(--borde);
      border-radius: 12px;
      background: var(--tarjeta);
      -webkit-backdrop-filter: var(--superficie-filtro);
      backdrop-filter: var(--superficie-filtro);
    }
    button {
      flex: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 4px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--suave);
      font-size: 0.9rem;
      cursor: pointer;
      white-space: nowrap;
    }
    button:hover:not(:disabled):not(.activa) {
      background: var(--menu-hover);
      color: var(--texto);
    }
    button.activa {
      background: var(--campo);
      color: var(--texto);
      font-weight: 600;
      cursor: default;
    }
    button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .punto {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }
    .punto.ok {
      background: var(--ok);
    }
    .punto.mal {
      background: var(--mal);
    }
  `,
})
export class Pestanas {
  readonly resultados = input.required<Resultado[]>();
  /** Ronda que se está jugando (0, 1, 2); null si ya terminó la partida. */
  readonly enCurso = input.required<number | null>();
  readonly seleccionada = input.required<number | null>();
  readonly seleccionar = output<number | null>();

  protected readonly pestanas = computed<Pestana[]>(() => {
    const resultados = this.resultados();
    const enCurso = this.enCurso();
    const sel = this.seleccionada();
    const lista: Pestana[] = Array.from({ length: RONDAS }, (_, i) => {
      const r = resultados[i];
      return {
        ronda: i,
        texto: `Canción ${i + 1}`,
        activa: sel === null ? i === enCurso : i === sel,
        habilitada: !!r || i === enCurso,
        estado: r ? (r.paso !== null ? 'ok' : 'mal') : null,
      };
    });
    if (enCurso === null) {
      lista.push({
        ronda: null,
        texto: 'Resumen',
        activa: sel === null,
        habilitada: true,
        estado: null,
      });
    }
    return lista;
  });
}
