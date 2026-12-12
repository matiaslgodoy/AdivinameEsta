import { Injectable, computed, inject, signal } from '@angular/core';
import { Artista, CATALOGO_MUSICAL, Tema } from '../core/catalogo/catalogo-musical';
import { ARTISTAS } from './artistas';
import { armarOpciones } from './buscador/sugerencias';

/**
 * Las bandas de la lista y sus temas populares, cargados una sola vez.
 * De acá salen los temas a adivinar, las sugerencias del buscador y la ficha.
 */
@Injectable({ providedIn: 'root' })
export class CatalogoJuego {
  private readonly musica = inject(CATALOGO_MUSICAL);

  readonly artistas = signal<Artista[]>([]);
  private readonly temas = signal<Tema[]>([]);

  readonly cargado = computed(() => this.artistas().length > 0);
  /** Opciones del buscador: solo rock nacional de la lista, sin versiones repetidas. */
  readonly opciones = computed(() => armarOpciones(this.temas()));

  async cargar(): Promise<void> {
    if (this.cargado()) return;
    const { artistas, temas } = await this.musica.cargarCatalogo(ARTISTAS);
    this.temas.set(temas);
    this.artistas.set(artistas);
  }

  /** Temas de una banda, del más al menos popular. */
  temasDe(artistaId: number): Tema[] {
    return this.temas().filter((t) => t.artista.id === artistaId);
  }
}
