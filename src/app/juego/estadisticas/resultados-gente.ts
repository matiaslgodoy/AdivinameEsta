import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { fechaCorta } from '../../core/util/fechas';
import { PartidaStore } from '../partida.store';
import { PASOS, Resultado, puntajeTotal } from '../reglas';
import { SegundosPipe } from '../segundos.pipe';
import {
  ESTADISTICAS,
  EstadisticasDelDia,
  porcentajeAcierto,
  porcentajeTop,
  promedioIntento,
  promedioPuntos,
} from './estadisticas';

interface Barra {
  etiqueta: string;
  /** Texto para lectores de pantalla y el tooltip. */
  detalle: string;
  cantidad: number;
  /** Ancho relativo a la barra más larga (0–100). */
  ancho: number;
  /** Es donde quedó el jugador. */
  mia: boolean;
}

/**
 * Diálogo "¿Cómo le fue a la gente?": el top en el que quedó el jugador y, por cada
 * tema del día, en qué intento lo sacó la gente. Se abre con `abrir()`.
 */
@Component({
  selector: 'app-resultados-gente',
  imports: [SegundosPipe],
  template: `
    <dialog #dialogo aria-labelledby="titulo-gente" (click)="alClickEnDialogo($event)">
      <header>
        <h2 id="titulo-gente">¿Cómo le fue a la gente?</h2>
        <button type="button" class="cerrar" aria-label="Cerrar" (click)="dialogo.close()">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div class="cuerpo">
        <div class="segmentos" role="tablist" aria-label="Qué ver">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="vista() === 0"
            (click)="vista.set(0)"
          >
            Total
          </button>
          @for (r of resultados(); track r.tema.id; let i = $index) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="vista() === i + 1"
              (click)="vista.set(i + 1)"
            >
              Tema {{ i + 1 }}
            </button>
          }
        </div>

        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
          <button type="button" class="secundario" (click)="cargar()">Reintentar</button>
        } @else if (!datos()) {
          <div class="spinner" aria-label="Cargando"></div>
        } @else if (vista() === 0) {
          <div class="numeros">
            <div>
              <small>Tus puntos</small>
              <strong>{{ misPuntos() }}</strong>
            </div>
            <div>
              <small>Promedio</small>
              <strong>{{ promedio() ?? '—' }}</strong>
            </div>
          </div>
          <div class="caja">
            <div class="caja-titulo">
              <span>Los temas de hoy</span>
              <small>{{ dia() }}</small>
            </div>
            <ul class="temas">
              @for (t of temasTotal(); track t.titulo) {
                <li>
                  <span class="nombre">
                    <strong>{{ t.titulo }}</strong>
                    <small>{{ t.artista }}</small>
                  </span>
                  <span class="porcentaje">{{ t.porcentaje }} %</span>
                  <span class="medidor" aria-hidden="true">
                    <span [style.width.%]="t.porcentaje"></span>
                  </span>
                </li>
              }
            </ul>
            <small class="nota">% de la gente que lo sacó</small>
          </div>
          <p class="top">
            @if (jugadores() > 1) {
              Quedaste en el <strong>top {{ top() }} %</strong> de hoy,
              entre {{ jugadores() }} personas.
            } @else {
              Sos de los primeros en terminar hoy. Volvé más tarde a ver cómo le fue a la gente.
            }
          </p>
        } @else {
          @if (resultadoVisto(); as r) {
            <p class="cancion">
              <small>El tema era</small>
              <strong>{{ r.tema.titulo }} — {{ r.tema.artista.nombre }}</strong>
            </p>
            <div class="numeros">
              <div>
                <small>Lo sacaste en</small>
                <strong>{{ r.paso === null ? '✗' : r.paso + 1 }}</strong>
              </div>
              <div>
                <small>Promedio</small>
                <strong>{{ promedioDelTema() ?? '—' }}</strong>
              </div>
            </div>
            <div class="caja">
              <div class="caja-titulo">
                <span>En qué intento lo sacaron</span>
                <small>{{ dia() }}</small>
              </div>
              <ul class="barras">
                @for (b of barras(); track b.etiqueta) {
                  <li [attr.title]="b.detalle" [attr.aria-label]="b.detalle">
                    <span class="etiqueta" aria-hidden="true">{{ b.etiqueta }}</span>
                    <span class="pista" aria-hidden="true">
                      <span
                        class="barra"
                        [class.mia]="b.mia"
                        [class.fallo]="b.etiqueta === '✗'"
                        [style.width.%]="b.ancho"
                      ></span>
                      <span class="cantidad">{{ b.cantidad }}</span>
                    </span>
                  </li>
                }
              </ul>
              <small class="nota">
                Intento 1 = {{ PASOS[0] | segundos }}, 5 = {{ PASOS[4] | segundos }}.
                Resaltado, el tuyo.
              </small>
            </div>
          }
        }
      </div>
    </dialog>
  `,
  styles: `
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
    }
    dialog {
      width: min(460px, calc(100vw - 24px));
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
      background: rgb(0 0 0 / 0.6);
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
    .cuerpo {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 18px 20px 22px;
    }
    .segmentos {
      display: flex;
      gap: 2px;
      padding: 3px;
      border: 1px solid var(--borde);
      border-radius: 999px;
      background: var(--campo);
    }
    .segmentos button {
      padding: 6px 14px;
      background: transparent;
      color: var(--suave);
      font-size: 0.9rem;
    }
    .segmentos button[aria-selected='true'] {
      background: var(--menu-hover);
      color: var(--texto);
    }
    .numeros {
      display: flex;
      padding: 12px 0;
      border-radius: 14px;
      background: var(--campo);
    }
    .numeros > div {
      display: flex;
      flex-direction: column;
      padding: 0 28px;
    }
    .numeros > div + div {
      border-left: 1px solid var(--borde);
    }
    .numeros strong {
      font-size: 2rem;
      font-variant-numeric: tabular-nums;
    }
    .cancion {
      display: flex;
      flex-direction: column;
      margin: 0;
      text-align: center;
    }
    .cancion small {
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .cancion strong {
      font-size: 1.2rem;
    }
    .caja {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
      padding: 16px 18px;
      border-radius: 14px;
      background: var(--campo);
    }
    .caja-titulo {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    ul {
      display: flex;
      flex-direction: column;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .barras {
      gap: 8px;
    }
    .barras li {
      display: grid;
      grid-template-columns: 1.2em 1fr;
      align-items: center;
      gap: 8px;
    }
    .etiqueta {
      font-weight: 700;
      text-align: right;
      color: var(--suave);
    }
    .pista {
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 26px;
      border-left: 1px solid var(--borde);
    }
    .barra {
      min-width: 4px;
      height: 26px;
      border-radius: 0 4px 4px 0;
      background: var(--barra-desbloqueada);
    }
    .barra.mia {
      background: var(--ok);
    }
    .barra.mia.fallo {
      background: var(--mal);
    }
    .cantidad {
      font-size: 0.85rem;
      color: var(--suave);
      font-variant-numeric: tabular-nums;
    }
    .temas {
      gap: 12px;
    }
    .temas li {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 4px 10px;
      text-align: left;
    }
    .nombre {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .nombre strong {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .porcentaje {
      align-self: center;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .medidor {
      grid-column: 1 / -1;
      height: 6px;
      border-radius: 3px;
      background: var(--barra);
      overflow: hidden;
    }
    .medidor span {
      display: block;
      height: 100%;
      border-radius: 3px;
      background: var(--barra-desbloqueada);
    }
    .nota {
      text-align: center;
    }
    .top {
      margin: 0;
      text-align: center;
      color: var(--suave);
    }
    .top strong {
      color: var(--texto);
    }
    .error {
      margin: 0;
      color: var(--mal);
    }
  `,
})
export class ResultadosGente {
  private readonly repo = inject(ESTADISTICAS);
  /** Para esperar que la partida propia llegue a la base antes de leer (así se cuenta). */
  private readonly partida = inject(PartidaStore, { optional: true });
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly PASOS = PASOS;

  readonly resultados = input.required<Resultado[]>();
  readonly fecha = input.required<string>();

  /** 0 = Total; 1…3 = cada tema. */
  protected readonly vista = signal(0);
  protected readonly datos = signal<EstadisticasDelDia | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly dia = computed(() => fechaCorta(this.fecha()));
  protected readonly misPuntos = computed(() => puntajeTotal(this.resultados()));
  protected readonly jugadores = computed(() => this.datos()?.jugadores ?? 0);
  protected readonly promedio = computed(() => promedioPuntos(this.datos()?.puntos ?? []));
  /** "33,3": con coma decimal, como se escribe acá. */
  protected readonly top = computed(() =>
    porcentajeTop(this.datos()?.puntos ?? [], this.misPuntos()).toLocaleString('es-AR'),
  );

  protected readonly temasTotal = computed(() =>
    this.resultados().map((r, i) => {
      const tema = this.datos()?.temas.find((t) => t.orden === i + 1);
      return {
        titulo: r.tema.titulo,
        artista: r.tema.artista.nombre,
        porcentaje: tema ? porcentajeAcierto(tema) : 0,
      };
    }),
  );

  protected readonly resultadoVisto = computed(() => this.resultados()[this.vista() - 1] ?? null);
  private readonly temaVisto = computed(
    () => this.datos()?.temas.find((t) => t.orden === this.vista()) ?? null,
  );
  protected readonly promedioDelTema = computed(() => {
    const t = this.temaVisto();
    return t ? promedioIntento(t) : null;
  });

  protected readonly barras = computed<Barra[]>(() => {
    const t = this.temaVisto();
    const paso = this.resultadoVisto()?.paso;
    const cantidades = [...(t?.aciertos ?? PASOS.map(() => 0)), t?.noSalio ?? 0];
    const total = cantidades.reduce((a, b) => a + b, 0);
    const maximo = Math.max(1, ...cantidades);
    return cantidades.map((cantidad, i) => {
      const noSalio = i === PASOS.length;
      const pct = total ? Math.round((cantidad / total) * 100) : 0;
      return {
        etiqueta: noSalio ? '✗' : String(i + 1),
        detalle: `${noSalio ? 'No lo sacaron' : `En el intento ${i + 1}`}: ${cantidad} (${pct} %)`,
        cantidad,
        ancho: (cantidad / maximo) * 100,
        mia: noSalio ? paso === null : paso === i,
      };
    });
  });

  /** Abre el diálogo (en "Total") y trae los números de hoy. */
  abrir(): void {
    this.vista.set(0);
    this.dialogo().nativeElement.showModal();
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.error.set(null);
    try {
      await this.partida?.esperarEnvio();
      this.datos.set(await this.repo.delDia(this.fecha()));
    } catch (e) {
      console.warn(e);
      this.error.set('No pudimos traer los resultados de la gente. Probá de nuevo.');
    }
  }

  /** Un click en el fondo oscuro (fuera de la caja) cierra el diálogo. */
  protected alClickEnDialogo(ev: MouseEvent): void {
    const dialogo = this.dialogo().nativeElement;
    if (ev.target !== dialogo) return;
    const caja = dialogo.getBoundingClientRect();
    const adentro =
      ev.clientX >= caja.left &&
      ev.clientX <= caja.right &&
      ev.clientY >= caja.top &&
      ev.clientY <= caja.bottom;
    if (!adentro) dialogo.close();
  }
}
