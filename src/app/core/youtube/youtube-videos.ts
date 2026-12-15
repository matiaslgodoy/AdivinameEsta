import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Tema } from '../catalogo/catalogo-musical';
import { VideoTema, VideosDeTemas } from '../catalogo/videos-tema';
import { guardarCache, leerCache } from '../util/cache-local';
import { elegirVideo, vistas } from './elegir-video';
import { YoutubeLista, YoutubeResultadoBusqueda, YoutubeVideo } from './youtube-tipos';

/** Las reproducciones cambian despacio; YouTube pide no guardar sus datos más de 30 días. */
const DURACION_CACHE = 7 * 24 * 60 * 60 * 1000;

/**
 * Busca el video del tema con la YouTube Data API v3.
 * En local pasa por el proxy de `ng serve` (/youtube → googleapis.com/youtube/v3), que le
 * agrega la clave desde `.env` (YOUTUBE_API_KEY), así no queda en el código del navegador.
 *
 * Cuota gratuita: 10.000 unidades por día. Cada tema cuesta 101 (búsqueda 100 + estadísticas 1),
 * o sea ~99 temas nuevos por día; por eso se cachea cada resultado en localStorage.
 */
@Injectable({ providedIn: 'root' })
export class YoutubeVideos implements VideosDeTemas {
  private readonly http = inject(HttpClient);
  private readonly base = '/youtube';

  async buscar(tema: Tema): Promise<VideoTema | null> {
    const clave = `adiviname-esta:youtube:v1:${tema.id}`;
    const guardado = leerCache<VideoTema | null>(clave, DURACION_CACHE);
    if (guardado !== null) return guardado;
    try {
      const video = await this.buscarEnYoutube(tema);
      // Solo se guarda lo encontrado: si no apareció, se vuelve a probar la próxima vez.
      if (video) guardarCache(clave, video);
      return video;
    } catch (e) {
      console.warn('No se pudo consultar YouTube (¿falta YOUTUBE_API_KEY en .env?)', e);
      return null;
    }
  }

  private async buscarEnYoutube(tema: Tema): Promise<VideoTema | null> {
    const busqueda = await firstValueFrom(
      this.http.get<YoutubeLista<YoutubeResultadoBusqueda>>(`${this.base}/search`, {
        params: {
          part: 'id',
          type: 'video',
          maxResults: 5,
          q: `${tema.artista.nombre} ${tema.titulo}`,
        },
      }),
    );
    const ids = (busqueda.items ?? []).flatMap((r) => (r.id.videoId ? [r.id.videoId] : []));
    if (!ids.length) return null;

    const videos = await firstValueFrom(
      this.http.get<YoutubeLista<YoutubeVideo>>(`${this.base}/videos`, {
        params: { part: 'snippet,statistics', id: ids.join(',') },
      }),
    );
    const elegido = elegirVideo(videos.items ?? [], tema.titulo, tema.artista.nombre);
    return elegido
      ? { url: `https://www.youtube.com/watch?v=${elegido.id}`, reproducciones: vistas(elegido) }
      : null;
  }
}
