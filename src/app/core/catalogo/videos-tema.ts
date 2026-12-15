import { InjectionToken } from '@angular/core';
import { Tema } from './catalogo-musical';

/** Video del tema en una plataforma de videos (hoy YouTube). */
export interface VideoTema {
  /** Link para verlo. */
  url: string;
  reproducciones: number;
}

/** Busca el video de un tema. Devuelve null si no lo encuentra o el servicio no está disponible. */
export interface VideosDeTemas {
  buscar(tema: Tema): Promise<VideoTema | null>;
}

export const VIDEOS_TEMA = new InjectionToken<VideosDeTemas>('VideosDeTemas');

/** Link a la búsqueda del tema en YouTube: sirve aunque no tengamos el video exacto. */
export function busquedaEnYoutube(tema: Tema): string {
  const q = `${tema.artista.nombre} ${tema.titulo}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
