import { Component, computed, input } from '@angular/core';
import { busquedaEnYoutube } from '../../core/catalogo/videos-tema';
import { Intentos } from '../intentos/intentos';
import { PASOS, Resultado } from '../reglas';
import { SegundosPipe } from '../segundos.pipe';

/** Una canción que ya jugó hoy: el tema, cómo le fue y lo que fue probando. */
@Component({
  selector: 'app-ronda-jugada',
  imports: [Intentos, SegundosPipe],
  template: `
    @let r = resultado();
    <section class="tarjeta">
      <div class="tema">
        <img [src]="r.tema.album.tapa" alt="" width="64" height="64" />
        <div>
          <h2>{{ r.tema.titulo }}</h2>
          <p class="artista">
            {{ r.tema.artista.nombre }} · <em>{{ r.tema.album.titulo }}</em>
          </p>
          <p class="veredicto" [class.ok]="r.paso !== null">
            @if (r.paso !== null) {
              Con {{ PASOS[r.paso] | segundos }} · +{{ r.puntos }}
            } @else {
              No salió · 0
            }
          </p>
        </div>
      </div>

      @if (r.intentos?.length) {
        <app-intentos [intentos]="r.intentos!" [paso]="-1" />
      } @else {
        <p class="sin-intentos">Esta canción la jugaste antes de que se guardaran los intentos.</p>
      }

      <div class="fila">
        <a class="secundario" [href]="r.tema.link" target="_blank" rel="noopener">
          Escuchalo en Deezer ↗
        </a>
        <a class="secundario" [href]="linkYoutube()" target="_blank" rel="noopener">
          Buscalo en YouTube ↗
        </a>
      </div>
    </section>
  `,
  styles: `
    .tema {
      display: flex;
      gap: 14px;
      align-items: center;
    }
    img {
      border-radius: 8px;
      flex-shrink: 0;
      object-fit: cover;
    }
    h2 {
      margin: 0;
      font-size: 1.15rem;
    }
    p {
      margin: 2px 0 0;
    }
    .artista {
      color: var(--suave);
    }
    .veredicto {
      font-weight: 700;
      color: var(--mal);
    }
    .sin-intentos {
      color: var(--suave);
      font-size: 0.9rem;
      text-align: center;
    }
    .veredicto.ok {
      color: var(--ok);
    }
  `,
})
export class RondaJugada {
  protected readonly PASOS = PASOS;
  readonly resultado = input.required<Resultado>();
  protected readonly linkYoutube = computed(() => busquedaEnYoutube(this.resultado().tema));
}
