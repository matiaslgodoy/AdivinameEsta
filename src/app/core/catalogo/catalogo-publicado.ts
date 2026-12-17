import { InjectionToken } from '@angular/core';
import { Catalogo } from './catalogo-musical';

/** El catálogo que armó el admin y que leen todos los jugadores. */
export interface CatalogoPublicado extends Catalogo {
  /** Las bandas que eligió el admin (por nombre, como las buscó en el servicio de música). */
  bandas: string[];
  /** Cuándo se armó (ISO). */
  actualizadoEn: string;
}

/**
 * Dónde vive el catálogo ya armado. Hoy es Supabase: el juego lo lee de ahí en vez de
 * pedirle a Deezer ~60 consultas por jugador.
 */
export interface CatalogoPublicadoRepo {
  /** El catálogo publicado, o null si todavía no se publicó ninguno. */
  leer(): Promise<CatalogoPublicado | null>;
  /** Reemplaza el catálogo (solo el admin). Devuelve la fecha de actualización. */
  publicar(catalogo: Omit<CatalogoPublicado, 'actualizadoEn'>): Promise<string>;
}

export const CATALOGO_PUBLICADO = new InjectionToken<CatalogoPublicadoRepo>(
  'CatalogoPublicadoRepo',
);
