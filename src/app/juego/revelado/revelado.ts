import { Component, computed, input, output } from '@angular/core';
import { VideoTema, busquedaEnYoutube } from '../../core/catalogo/videos-tema';
import { PASOS, Resultado } from '../reglas';
import { Festejo } from '../festejo/festejo';
import { SegundosPipe } from '../segundos.pipe';

/** Muestra el tema al terminar la ronda, acertado o no. */
@Component({
  selector: 'app-revelado',
  imports: [Festejo, SegundosPipe],
  template: `
    @if (acerto()) {
      <app-festejo />
    }
    <section class="tarjeta centro" [class.festejando]="acerto()">
      <p class="veredicto" [class.ok]="resultado().paso !== null">
        @let paso = resultado().paso;
        @if (paso !== null) {
          ¡Bien ahí! Con {{ PASOS[paso] | segundos }} · +{{ resultado().puntos }}
        } @else {
          Esta no salió…
        }
      </p>
      <img
        class="tapa"
        [src]="resultado().tema.album.tapaGrande"
        [alt]="resultado().tema.album.titulo"
      />
      <h2>{{ resultado().tema.titulo }}</h2>
      <p class="artista">
        {{ resultado().tema.artista.nombre }} · <em>{{ resultado().tema.album.titulo }}</em>
      </p>
      <div class="fila">
        <button class="secundario" (click)="escucharCompleto.emit()">
          {{ sonando() ? '❚❚ Pausa' : '▶ Escuchar 30 s' }}
        </button>
        <a class="secundario" [href]="resultado().tema.link" target="_blank" rel="noopener">
          Escuchalo en Deezer ↗
        </a>
        <a class="secundario" [href]="linkYoutube()" target="_blank" rel="noopener">
          Miralo en YouTube ↗
        </a>
      </div>
      <button class="primario" (click)="siguiente.emit()">
        {{ esUltima() ? 'Ver resultado' : 'Siguiente tema' }}
      </button>
    </section>
  `,
  styles: `
    /* Contenedor del festejo: el confeti (z-index -1) queda detrás de la tarjeta. */
    :host {
      display: block;
      position: relative;
      isolation: isolate;
    }
    /* Al acertar, el reborde titila entre amarillo, blanco y naranja. */
    .festejando {
      border-width: 2px;
      animation: reborde 1.2s linear infinite;
    }
    @keyframes reborde {
      0%,
      100% {
        border-color: var(--festejo-1);
        box-shadow:
          var(--superficie-sombra),
          0 0 18px var(--festejo-brillo-1);
      }
      33% {
        border-color: var(--festejo-2);
        box-shadow:
          var(--superficie-sombra),
          0 0 18px var(--festejo-brillo-2);
      }
      66% {
        border-color: var(--festejo-3);
        box-shadow:
          var(--superficie-sombra),
          0 0 18px var(--festejo-brillo-3);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .festejando {
        animation: none;
        border-color: var(--festejo-1);
      }
    }
    .veredicto {
      font-weight: 700;
      color: var(--mal);
      margin: 0;
    }
    .veredicto.ok {
      color: var(--ok);
    }
    .tapa {
      width: 220px;
      height: 220px;
      border-radius: 12px;
      object-fit: cover;
      box-shadow: 0 10px 30px var(--sombra);
    }
    h2 {
      margin: 0;
    }
    .artista {
      margin: 0;
      color: var(--suave);
    }
  `,
})
export class Revelado {
  protected readonly PASOS = PASOS;
  readonly resultado = input.required<Resultado>();
  readonly sonando = input.required<boolean>();
  /** Video encontrado en YouTube; si no hay, el botón lleva a la búsqueda. */
  readonly video = input<VideoTema | null | undefined>(undefined);
  /** Si es el último tema de la partida. */
  readonly esUltima = input.required<boolean>();
  readonly escucharCompleto = output<void>();
  readonly siguiente = output<void>();

  protected readonly acerto = computed(() => this.resultado().paso !== null);

  protected readonly linkYoutube = computed(
    () => this.video()?.url ?? busquedaEnYoutube(this.resultado().tema),
  );
}
