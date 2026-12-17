import { Component, computed, input, signal } from '@angular/core';
import { ResultadosGente } from '../estadisticas/resultados-gente';
import { PUNTOS, RONDAS, Resultado, cuadros, puntajeTotal, textoParaCompartir } from '../reglas';

/** Pantalla final de la partida del día. Se carga diferida (`@defer`). */
@Component({
  selector: 'app-resultados',
  imports: [ResultadosGente],
  template: `
    <section class="tarjeta centro">
      <p class="total">
        {{ puntaje() }}<small>/{{ MAXIMO }}</small>
      </p>
      <ul class="resumen">
        @for (r of resultados(); track r.tema.id) {
          <li>
            <img [src]="r.tema.album.tapa" alt="" width="40" height="40" />
            <span class="tema">
              <strong>{{ r.tema.titulo }}</strong>
              <small>{{ r.tema.artista.nombre }}</small>
            </span>
            <span class="cuadros">{{ cuadros(r) }}</span>
          </li>
        }
      </ul>
      <div class="fila">
        <button class="primario" (click)="compartir()">
          {{ copiado() ? '¡Copiado!' : 'Copiar resultado' }}
        </button>
        <button class="secundario" (click)="gente.abrir()">¿Cómo le fue a la gente?</button>
      </div>
      <p class="manana">Para jugar más, esperá a mañana con nuevas canciones. 🎸</p>
    </section>
    <app-resultados-gente #gente [resultados]="resultados()" [fecha]="fecha()" />
  `,
  styles: `
    .total {
      font-size: 3.5rem;
      font-weight: 900;
      margin: 0;
      color: var(--acento);
    }
    .total small {
      font-size: 1.2rem;
    }
    .resumen {
      list-style: none;
      padding: 0;
      margin: 0;
      width: 100%;
    }
    .resumen li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 8px;
      border-radius: 6px;
      text-align: left;
    }
    img {
      border-radius: 4px;
      flex-shrink: 0;
    }
    .tema {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }
    strong {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .manana {
      margin: 0;
      color: var(--suave);
    }
    .cuadros {
      font-size: 0.8rem;
      letter-spacing: 1px;
    }
  `,
})
export class Resultados {
  protected readonly MAXIMO = RONDAS * PUNTOS[0];
  protected readonly cuadros = cuadros;

  readonly resultados = input.required<Resultado[]>();
  /** Día de la partida (`AAAA-MM-DD`), para el texto que se comparte. */
  readonly fecha = input.required<string>();
  protected readonly copiado = signal(false);

  protected readonly puntaje = computed(() => puntajeTotal(this.resultados()));

  protected async compartir(): Promise<void> {
    try {
      await navigator.clipboard.writeText(textoParaCompartir(this.resultados(), this.fecha()));
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      /* el portapapeles puede no estar disponible */
    }
  }
}
