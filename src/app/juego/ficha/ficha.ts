import { Component, computed, input } from '@angular/core';
import { VideoTema } from '../../core/catalogo/videos-tema';
import { numeroRedondo } from '../dificultad';
import { Ficha as DatosFicha } from './armar-ficha';

/** Año, fans, reproducciones en YouTube y dificultad del tema que se está jugando. */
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
        <strong [class.cargando]="ficha().fans === null">{{ ficha().fans ?? '…' }}</strong>
      </div>
      <div>
        <span>Vistas en YouTube</span>
        <strong [class.cargando]="video() === undefined">{{ reproducciones() }}</strong>
      </div>
      <div>
        <span>Dificultad</span>
        @if (ficha().nivel; as nivel) {
          <strong [style.color]="nivel.color">{{ nivel.nombre }}</strong>
          <small>par {{ nivel.par }}</small>
        } @else {
          <strong class="cargando">…</strong>
        }
      </div>
    </section>
  `,
  styles: `
    .ficha {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: var(--ficha-fondo);
      border: 1px solid var(--ficha-borde);
      -webkit-backdrop-filter: var(--superficie-filtro);
      backdrop-filter: var(--superficie-filtro);
      box-shadow: var(--superficie-sombra);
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
    @media (max-width: 520px) {
      .ficha {
        grid-template-columns: repeat(2, 1fr);
        row-gap: 10px;
      }
    }
    .ficha small {
      color: var(--suave);
      font-size: 0.75rem;
    }
    .ficha .cargando {
      color: var(--suave);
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
  /** `undefined` mientras se busca, `null` si no se encontró. */
  readonly video = input<VideoTema | null | undefined>(undefined);

  protected readonly reproducciones = computed(() => {
    const video = this.video();
    if (video === undefined) return '…';
    return video ? numeroRedondo(video.reproducciones) : '—';
  });
}
