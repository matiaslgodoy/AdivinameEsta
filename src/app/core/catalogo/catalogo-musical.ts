import { InjectionToken } from '@angular/core';

/** Banda tal como la usa el juego, sin importar de qué servicio venga. */
export interface Artista {
  id: number;
  nombre: string;
  /** Seguidores en el servicio de música (sirve para estimar qué tan conocida es). */
  fans: number;
}

export interface Tema {
  id: number;
  titulo: string;
  artista: { id: number; nombre: string };
  album: { titulo: string; tapa: string; tapaGrande: string };
  /** Link para escuchar el tema completo en el servicio. */
  link: string;
  /** URL del fragmento de audio. Puede vencer: para reproducir, pedir `detalleTema`. */
  preview: string;
  /** Más alto = más escuchado. */
  popularidad: number;
}

export interface DetalleTema {
  /** URL del fragmento recién generada. */
  preview: string;
  /** Fecha `AAAA-MM-DD`, si el servicio la conoce. */
  fechaLanzamiento?: string;
  /** El tema completo (para los temas del día que no están en el catálogo cargado). */
  tema?: Tema;
}

export interface Catalogo {
  artistas: Artista[];
  /** Temas populares de cada banda, en orden de popularidad dentro de cada una. */
  temas: Tema[];
}

/** Fuente de música del juego. Hoy es Deezer; se puede reemplazar sin tocar el juego. */
export interface CatalogoMusical {
  /**
   * Bandas pedidas (por nombre) y sus temas populares con preview disponible.
   * Con `fresco`, ignora cualquier copia guardada y lo vuelve a pedir todo.
   */
  cargarCatalogo(nombres: readonly string[], opciones?: { fresco?: boolean }): Promise<Catalogo>;
  detalleTema(id: number): Promise<DetalleTema>;
}

export const CATALOGO_MUSICAL = new InjectionToken<CatalogoMusical>('CatalogoMusical');
