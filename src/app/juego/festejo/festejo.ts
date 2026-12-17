import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Colores del festejo: amarillo, blanco y naranja, con algo de azul y verde del juego. */
const COLORES = ['#ffd23f', '#ffffff', '#ff8c1a', '#ffd23f', '#ff8c1a', '#5b8def', '#3fb96b'];
const CONFETIS = 60;
const SERPENTINAS = 14;

interface Pieza {
  readonly tipo: 'confeti' | 'serpentina';
  readonly color: string;
  readonly estilo: Record<string, string>;
}

const azar = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Explosión de confeti y serpentinas que sale de detrás de la tarjeta.
 * Va dentro de un contenedor con `position: relative; isolation: isolate`: la capa queda
 * con z-index -1, así las piezas arrancan tapadas por la tarjeta y asoman por los bordes.
 */
@Component({
  selector: 'app-festejo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    @for (pieza of piezas; track $index) {
      @if (pieza.tipo === 'confeti') {
        <span class="pieza confeti" [style]="pieza.estilo"></span>
      } @else {
        <svg class="pieza serpentina" [style]="pieza.estilo" viewBox="0 0 12 64">
          <path
            d="M6 2 q6 7.5 0 15 t0 15 t0 15 t0 15"
            fill="none"
            [attr.stroke]="pieza.color"
            stroke-width="3"
            stroke-linecap="round"
          />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: -1;
      pointer-events: none;
    }
    .pieza {
      position: absolute;
      left: var(--x);
      top: var(--y);
      opacity: 0;
      animation: volar var(--duracion) cubic-bezier(0.15, 0.7, 0.35, 1) var(--demora) forwards;
    }
    .confeti {
      width: var(--ancho);
      height: var(--alto);
      background: var(--color);
      border-radius: 2px;
    }
    .serpentina {
      width: 12px;
      height: 64px;
      overflow: visible;
    }
    /* Sale disparada hacia afuera, gira y después cae un poco mientras se desvanece. */
    @keyframes volar {
      0% {
        opacity: 1;
        transform: translate(-50%, -50%) rotate(0deg) scale(0.5);
      }
      65% {
        opacity: 1;
        transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) rotate(var(--giro))
          scale(1);
      }
      100% {
        opacity: 0;
        transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + var(--caida)))
          rotate(calc(var(--giro) * 1.4)) scale(1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .pieza {
        display: none;
      }
    }
  `,
})
export class Festejo {
  protected readonly piezas: readonly Pieza[] = [
    ...Array.from({ length: CONFETIS }, () => crearPieza('confeti')),
    ...Array.from({ length: SERPENTINAS }, () => crearPieza('serpentina')),
  ];
}

function crearPieza(tipo: Pieza['tipo']): Pieza {
  const color = COLORES[Math.floor(Math.random() * COLORES.length)];
  // Hacia arriba y a los costados (de -200° a 20°), casi nunca para abajo.
  const angulo = (azar(-200, 20) * Math.PI) / 180;
  const distancia = azar(260, 460);
  const serpentina = tipo === 'serpentina';
  return {
    tipo,
    color,
    estilo: {
      '--x': `${azar(30, 70)}%`,
      '--y': `${azar(25, 55)}%`,
      '--dx': `${Math.cos(angulo) * distancia}px`,
      '--dy': `${Math.sin(angulo) * distancia * 0.9}px`,
      '--caida': `${azar(80, 200)}px`,
      '--giro': `${azar(-720, 720)}deg`,
      '--duracion': `${azar(serpentina ? 2.2 : 1.6, serpentina ? 3.2 : 2.6)}s`,
      '--demora': `${azar(0, 0.5)}s`,
      '--ancho': `${azar(6, 10)}px`,
      '--alto': `${azar(10, 16)}px`,
      '--color': color,
    },
  };
}
