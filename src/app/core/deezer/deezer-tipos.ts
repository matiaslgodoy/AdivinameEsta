/** Formas de las respuestas de la API pública de Deezer (solo los campos que usamos). */

export interface DeezerArtist {
  id: number;
  name: string;
  nb_fan: number;
}

export interface DeezerTrack {
  id: number;
  title: string;
  readable: boolean;
  preview: string;
  link: string;
  rank: number;
  artist: { id: number; name: string };
  album: { id: number; title: string; cover_medium: string; cover_big: string };
}

export interface DeezerTrackDetalle extends DeezerTrack {
  release_date?: string;
}

export interface DeezerError {
  error?: { type: string; message: string; code: number };
}

export interface DeezerList<T> extends DeezerError {
  data: T[];
}
