import { Injectable, computed, inject, signal } from '@angular/core';
import { Artista, CATALOGO_MUSICAL, Tema } from '../core/catalogo/catalogo-musical';
import { ARTISTAS } from './artistas';
import { armarOpciones } from './buscador/sugerencias';
import { claveTema } from './reglas';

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

  private carga: Promise<void> | null = null;

  /** Carga una sola vez, aunque lo pidan varios a la vez; si falla, el próximo vuelve a probar. */
  cargar(): Promise<void> {
    if (this.cargado()) return Promise.resolve();
    this.carga ??= this.traer().catch((e) => {
      this.carga = null;
      throw e;
    });
    return this.carga;
  }

  private async traer(): Promise<void> {
    const { artistas, temas } = await this.musica.cargarCatalogo(ARTISTAS);
    this.temas.set(temas);
    this.artistas.set(artistas);
  }

  temaPorId(id: number): Tema | undefined {
    return this.temas().find((t) => t.id === id);
  }

  /**
   * Temas de una banda, del más al menos popular, con una sola versión de cada uno
   * (la más escuchada), para no elegir dos veces el mismo tema en vivo y de estudio.
   */
  temasDe(artistaId: number): Tema[] {
    const vistos = new Set<string>();
    return this.temas().filter((t) => {
      if (t.artista.id !== artistaId) return false;
      const clave = claveTema(t);
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
  }
}
