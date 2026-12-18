import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { MS_POR_FICHA } from '../palabrita.store';
import { EstadoLetra, IntentoEvaluado } from '../reglas';

interface Casilla {
  letra: string;
  estado: EstadoLetra | 'escrita' | 'vacia';
}

/**
 * La grilla de intentos: no usa inputs. Las letras llegan por el teclado (físico o de la
 * pantalla) y las maneja el store; con un click se elige en qué casillero de la fila actual
 * escribir (para anotarse letras donde quiera, sean correctas o no).
 */
@Component({
  selector: 'app-tablero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tablero" [style.--largo]="largo()" role="grid" aria-label="Intentos">
      @for (fila of filas(); track $index; let f = $index) {
        <div
          class="fila"
          role="row"
          [class.sacudir]="f === filaActual() && sacudiendo()"
          [class.revelando]="f === revelando()"
          [attr.aria-label]="etiqueta(fila, f)"
        >
          @for (casilla of fila; track $index; let i = $index) {
            <div
              class="casilla"
              role="gridcell"
              [class]="casilla.estado"
              [class.editable]="f === filaActual() && editable()"
              [class.elegida]="f === filaActual() && editable() && i === cursor()"
              [attr.aria-selected]="f === filaActual() && editable() ? i === cursor() : null"
              [style.--demora]="i * MS_POR_FICHA + 'ms'"
              (click)="f === filaActual() && editable() && elegir.emit(i)"
            >
              {{ casilla.letra }}
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      justify-content: center;
    }
    .tablero {
      /* Entra a lo ancho y deja lugar al encabezado y al teclado a lo alto. */
      --tam: max(
        34px,
        min(58px, calc((100vw - 48px) / var(--largo) - 6px), calc((100dvh - 420px) / 6 - 6px))
      );
      display: grid;
      gap: 6px;
    }
    .fila {
      display: grid;
      grid-template-columns: repeat(var(--largo), var(--tam));
      gap: 6px;
    }
    .casilla {
      display: grid;
      place-items: center;
      width: var(--tam);
      height: var(--tam);
      border-radius: 8px;
      border: 2px solid var(--casilla-borde);
      background: var(--casilla);
      color: var(--texto);
      font-size: calc(var(--tam) * 0.5);
      font-weight: 800;
      text-transform: uppercase;
      user-select: none;
    }
    .editable {
      cursor: pointer;
    }
    /* El casillero donde cae la próxima letra. */
    .elegida {
      border-color: var(--casilla-escrita);
      box-shadow: inset 0 -4px 0 var(--casilla-escrita);
    }
    .escrita {
      border-color: var(--casilla-escrita);
      animation: latido 120ms ease-out;
    }
    .ok,
    .casi,
    .no {
      border-color: transparent;
      color: var(--sobre-estado);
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
    /* Al mandar, cada ficha se da vuelta una atrás de otra y muestra su color a mitad del giro. */
    .revelando .casilla {
      /* 600 ms = 2 × MS_POR_FICHA */
      animation: girar 600ms ease-in-out var(--demora) backwards;
    }
    .sacudir {
      animation: sacudir 400ms ease-in-out;
    }
    @keyframes girar {
      0% {
        transform: rotateX(0);
        background: var(--casilla);
        border-color: var(--casilla-escrita);
        color: var(--texto);
      }
      49% {
        background: var(--casilla);
        border-color: var(--casilla-escrita);
        color: var(--texto);
      }
      50% {
        transform: rotateX(90deg);
      }
      100% {
        transform: rotateX(0);
      }
    }
    @keyframes latido {
      50% {
        transform: scale(1.08);
      }
    }
    @keyframes sacudir {
      20%,
      60% {
        transform: translateX(-6px);
      }
      40%,
      80% {
        transform: translateX(6px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .revelando .casilla,
      .sacudir,
      .escrita {
        animation: none;
      }
    }
  `,
})
export class Tablero {
  readonly evaluados = input.required<readonly IntentoEvaluado[]>();
  /** Casilleros de la fila actual ('' = vacío). */
  readonly letras = input.required<readonly string[]>();
  /** Casillero elegido de la fila actual. */
  readonly cursor = input(0);
  /** Si se puede elegir casillero (jugando y sin fila dándose vuelta). */
  readonly editable = input(false);
  /** Eligió un casillero de la fila actual con un click. */
  readonly elegir = output<number>();
  readonly largo = input.required<number>();
  readonly intentos = input.required<number>();
  readonly revelando = input<number | null>(null);
  /** Cambia cada vez que hay que sacudir la fila actual. */
  readonly sacudidas = input(0);

  protected readonly MS_POR_FICHA = MS_POR_FICHA;
  protected readonly filaActual = computed(() => this.evaluados().length);
  protected readonly sacudiendo = signal(false);

  protected readonly filas = computed<Casilla[][]>(() => {
    const largo = this.largo();
    const vacia = (): Casilla => ({ letra: '', estado: 'vacia' });
    return Array.from({ length: this.intentos() }, (_, f) => {
      const evaluado = this.evaluados()[f];
      if (evaluado) return evaluado.map((l) => ({ letra: l.letra, estado: l.estado }));
      if (f === this.filaActual()) {
        const letras = this.letras();
        return Array.from({ length: largo }, (_, i) =>
          letras[i] ? { letra: letras[i], estado: 'escrita' as const } : vacia(),
        );
      }
      return Array.from({ length: largo }, vacia);
    });
  });

  constructor() {
    // Reinicia la animación de sacudir cada vez que llega una sacudida nueva.
    effect((onCleanup) => {
      if (!this.sacudidas()) return;
      this.sacudiendo.set(true);
      const t = setTimeout(() => this.sacudiendo.set(false), 400);
      onCleanup(() => clearTimeout(t));
    });
  }

  private static readonly NOMBRE: Record<Casilla['estado'], string> = {
    ok: 'en su lugar',
    casi: 'en otro lugar',
    no: 'no está',
    escrita: '',
    vacia: '',
  };

  /** Para lectores de pantalla: "Intento 1: A en su lugar, G no está…". */
  protected etiqueta(fila: Casilla[], f: number): string {
    if (!this.evaluados()[f]) return `Intento ${f + 1}`;
    return `Intento ${f + 1}: ${fila.map((c) => `${c.letra} ${Tablero.NOMBRE[c.estado]}`).join(', ')}`;
  }
}
