import { Injectable, computed, inject, signal } from '@angular/core';
import { Artista, CATALOGO_MUSICAL, Catalogo, Tema } from '../core/catalogo/catalogo-musical';
import { CATALOGO_PUBLICADO } from '../core/catalogo/catalogo-publicado';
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
  private readonly publicado = inject(CATALOGO_PUBLICADO);

  readonly artistas = signal<Artista[]>([]);
  private readonly temas = signal<Tema[]>([]);
  readonly cantidadTemas = computed(() => this.temas().length);
  /** Bandas con las que se armó el catálogo (las del admin o, si no publicó, las de `ARTISTAS`). */
  readonly bandas = signal<readonly string[]>(ARTISTAS);
  /** Cuándo publicó el admin el catálogo; null si se armó en el momento con Deezer. */
  readonly actualizadoEn = signal<string | null>(null);

  readonly cargado = computed(() => this.artistas().length > 0);
  /** La última carga falló (el buscador ofrece reintentar). */
  readonly fallo = signal(false);
  /** Opciones del buscador: solo rock nacional de la lista, sin versiones repetidas. */
  readonly opciones = computed(() => armarOpciones(this.temas()));

  private carga: Promise<void> | null = null;
  /** Temas que se tienen que poder elegir aunque no vengan en el catálogo (ver `asegurar`). */
  private readonly asegurados: Tema[] = [];

  /** Carga una sola vez, aunque lo pidan varios a la vez; si falla, el próximo vuelve a probar. */
  cargar(): Promise<void> {
    if (this.cargado()) return Promise.resolve();
    if (!this.carga) {
      this.fallo.set(false);
      this.carga = this.traer().catch((e) => {
        this.carga = null;
        this.fallo.set(true);
        throw e;
      });
    }
    return this.carga;
  }

  /**
   * Primero el catálogo publicado por el admin (Supabase): cero consultas a Deezer.
   * Solo si todavía no hay uno publicado (o la base falla) se arma con Deezer, como antes.
   */
  private async traer(): Promise<void> {
    const publicado = await this.publicado.leer().catch((e) => {
      console.warn('No se pudo leer el catálogo publicado; se arma con Deezer.', e);
      return null;
    });
    if (publicado?.temas.length) {
      this.bandas.set(publicado.bandas);
      this.actualizadoEn.set(publicado.actualizadoEn);
      this.poner(publicado);
      return;
    }
    this.poner(await this.musica.cargarCatalogo(ARTISTAS));
  }

  /**
   * (Admin) Vuelve a armar el catálogo con Deezer para estas bandas y lo publica:
   * desde ahí, todos los jugadores lo leen de la base.
   */
  async actualizar(bandas: readonly string[]): Promise<void> {
    const catalogo = await this.musica.cargarCatalogo(bandas, { fresco: true });
    if (!catalogo.temas.length) throw new Error('Deezer no devolvió temas para esas bandas.');
    const actualizadoEn = await this.publicado.publicar({ bandas: [...bandas], ...catalogo });
    this.bandas.set([...bandas]);
    this.actualizadoEn.set(actualizadoEn);
    this.poner(catalogo);
  }

  private poner({ artistas, temas }: Catalogo): void {
    this.temas.set(temas);
    this.artistas.set(artistas);
    this.sumarAsegurados();
  }

  /**
   * Suma al buscador temas que no estaban en el catálogo (ej. un tema del día que ya no
   * está entre los populares de Deezer): el tema que suena siempre se tiene que poder elegir.
   * Se puede llamar antes de que llegue el catálogo: quedan anotados y se suman al cargarlo.
   */
  asegurar(temas: readonly Tema[]): void {
    for (const t of temas) {
      if (!this.asegurados.some((a) => a.id === t.id)) this.asegurados.push(t);
    }
    this.sumarAsegurados();
  }

  private sumarAsegurados(): void {
    const faltan = this.asegurados.filter((t) => !this.temaPorId(t.id));
    if (faltan.length) this.temas.update((lista) => [...lista, ...faltan]);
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
