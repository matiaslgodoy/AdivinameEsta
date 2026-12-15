/** Respuestas crudas de la YouTube Data API v3 (solo lo que usamos). */

export interface YoutubeLista<T> {
  items?: T[];
}

export interface YoutubeResultadoBusqueda {
  id: { videoId?: string };
}

export interface YoutubeVideo {
  id: string;
  snippet: { title: string; channelTitle: string };
  statistics: { viewCount?: string };
}
