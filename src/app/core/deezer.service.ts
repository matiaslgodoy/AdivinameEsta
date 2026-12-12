import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { normalizar } from './normalize';

export interface DeezerArtist {
  id: number;
  name: string;
  picture_medium: string;
  nb_fan: number;
}

export interface DeezerTrack {
  id: number;
  title: string;
  title_short: string;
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

interface DeezerError {
  error?: { type: string; message: string; code: number };
}

interface DeezerList<T> {
  data: T[];
  error?: { type: string; message: string; code: number };
}

/**
 * Acceso a la API pública de Deezer (sin login).
 * En local pasa por el proxy de `ng serve` (/deezer → https://api.deezer.com)
 * porque la API no permite llamadas directas desde el navegador (CORS).
 */
@Injectable({ providedIn: 'root' })
export class DeezerService {
  private readonly http = inject(HttpClient);
  private readonly base = '/deezer';
  private readonly artistCache = new Map<string, DeezerArtist | null>();
  private readonly topCache = new Map<number, DeezerTrack[]>();

  // --- Límite de consultas ---
  // Deezer permite ~50 consultas cada 5 s por IP. Nos quedamos en 40 para tener margen.
  private static readonly MAX_POR_VENTANA = 40;
  private static readonly VENTANA_MS = 5000;
  private readonly marcas: number[] = [];

  /** Espera hasta que haya lugar en la ventana de 5 s. */
  private async turno(): Promise<void> {
    for (;;) {
      const ahora = Date.now();
      while (this.marcas.length && ahora - this.marcas[0] > DeezerService.VENTANA_MS) {
        this.marcas.shift();
      }
      if (this.marcas.length < DeezerService.MAX_POR_VENTANA) {
        this.marcas.push(ahora);
        return;
      }
      await esperar(DeezerService.VENTANA_MS - (ahora - this.marcas[0]) + 50);
    }
  }

  /** Hace la consulta respetando el límite y reintenta si Deezer igual corta por cuota (código 4). */
  private async pedir<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    for (let intento = 0; ; intento++) {
      await this.turno();
      const res = await firstValueFrom(
        this.http.get<T & DeezerError>(`${this.base}${path}`, { params }),
      );
      if (!res.error) return res;
      if (res.error.code === 4 && intento < 3) {
        await esperar(5500 * (intento + 1));
        continue;
      }
      throw new Error(
        res.error.code === 4
          ? 'Deezer está recibiendo demasiadas consultas. Esperá unos segundos y reintentá.'
          : `Deezer: ${res.error.message} (código ${res.error.code})`,
      );
    }
  }

  private async get<T>(path: string, params: Record<string, string | number>): Promise<T[]> {
    const res = await this.pedir<DeezerList<T>>(path, params);
    return res.data ?? [];
  }

  /** Para endpoints que devuelven un solo objeto (ej. /track/{id}). */
  private getOne<T>(path: string): Promise<T> {
    return this.pedir<T>(path);
  }

  // --- Catálogo con caché en el navegador ---
  private static readonly CLAVE_CACHE = 'adiviname-esta:catalogo:v1';
  private static readonly DURACION_CACHE_MS = 24 * 60 * 60 * 1000;

  /**
   * Artistas de la lista + sus temas populares. Se guarda 24 h en localStorage para que
   * recargar la página no vuelva a hacer ~60 consultas. Los previews se piden frescos
   * al elegir cada tema (las URLs de audio vencen).
   */
  async cargarCatalogo(
    nombres: readonly string[],
  ): Promise<{ artistas: Map<string, DeezerArtist>; temas: DeezerTrack[] }> {
    const guardado = leerCache(DeezerService.CLAVE_CACHE);
    const mismaLista =
      guardado &&
      Date.now() - guardado.fecha < DeezerService.DURACION_CACHE_MS &&
      nombres.every((n) => guardado.artistas.some(([nombre]) => nombre === n));

    if (guardado && mismaLista) {
      const artistas = new Map(guardado.artistas.filter(([n]) => nombres.includes(n)));
      artistas.forEach((a, n) => this.artistCache.set(n, a));
      for (const t of guardado.temas) {
        const lista = this.topCache.get(t.artist.id) ?? [];
        lista.push(t);
        this.topCache.set(t.artist.id, lista);
      }
      return { artistas, temas: guardado.temas };
    }

    const artistas = await this.precargarArtistas(nombres);
    const ids = [...new Set([...artistas.values()].map((a) => a.id))];
    const temas = await this.precargarTemas(ids);
    guardarCache(DeezerService.CLAVE_CACHE, {
      fecha: Date.now(),
      artistas: [...artistas.entries()],
      temas: temas.map(recortar),
    });
    return { artistas, temas };
  }

  /** Datos completos del tema (incluye la fecha de lanzamiento). */
  detalleTema(id: number): Promise<DeezerTrackDetalle> {
    return this.getOne<DeezerTrackDetalle>(`/track/${id}`);
  }

  /**
   * Busca todos los artistas de la lista (de a 5 a la vez, para no pasarse del límite
   * de Deezer) y devuelve sus fans. Queda en caché para las partidas siguientes.
   */
  async precargarArtistas(nombres: readonly string[]): Promise<Map<string, DeezerArtist>> {
    const resultado = new Map<string, DeezerArtist>();
    for (let i = 0; i < nombres.length; i += 5) {
      const tanda = nombres.slice(i, i + 5);
      const artistas = await Promise.all(
        tanda.map((n) => this.buscarArtista(n).catch(() => null)),
      );
      artistas.forEach((a, j) => a && resultado.set(tanda[j], a));
    }
    return resultado;
  }

  /** Temas populares de varios artistas (de a 5 a la vez). Arma el catálogo del buscador. */
  async precargarTemas(artistIds: readonly number[]): Promise<DeezerTrack[]> {
    const todos: DeezerTrack[] = [];
    for (let i = 0; i < artistIds.length; i += 5) {
      const tanda = await Promise.all(
        artistIds.slice(i, i + 5).map((id) => this.temasPopulares(id).catch(() => [])),
      );
      tanda.forEach((t) => todos.push(...t));
    }
    return todos;
  }

  /** Busca el artista y se queda con el que tenga el nombre más parecido. */
  async buscarArtista(nombre: string): Promise<DeezerArtist | null> {
    if (this.artistCache.has(nombre)) return this.artistCache.get(nombre)!;
    const lista = await this.get<DeezerArtist>('/search/artist', { q: nombre, limit: 5 });
    const objetivo = normalizar(nombre);
    const artista = lista.find((a) => normalizar(a.name) === objetivo) ?? lista[0] ?? null;
    this.artistCache.set(nombre, artista);
    return artista;
  }

  /** Temas más escuchados del artista que tienen preview disponible. */
  async temasPopulares(artistId: number): Promise<DeezerTrack[]> {
    if (this.topCache.has(artistId)) return this.topCache.get(artistId)!;
    const temas = (await this.get<DeezerTrack>(`/artist/${artistId}/top`, { limit: 50 })).filter(
      (t) => t.readable && !!t.preview,
    );
    this.topCache.set(artistId, temas);
    return temas;
  }

  /** Para el autocompletado. Busca en todo Deezer, como hace Songless. */
  buscarTemas(q: string, index = 0, limit = 10): Promise<DeezerTrack[]> {
    return this.get<DeezerTrack>('/search/track', { q, index, limit });
  }
}

function esperar(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

interface CacheCatalogo {
  fecha: number;
  artistas: [string, DeezerArtist][];
  temas: DeezerTrack[];
}

function leerCache(clave: string): CacheCatalogo | null {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? (JSON.parse(texto) as CacheCatalogo) : null;
  } catch {
    return null;
  }
}

function guardarCache(clave: string, datos: CacheCatalogo): void {
  try {
    localStorage.setItem(clave, JSON.stringify(datos));
  } catch {
    /* sin espacio o localStorage bloqueado: seguimos sin caché */
  }
}

/** Solo los campos que usa el juego, para que la caché ocupe poco. */
function recortar(t: DeezerTrack): DeezerTrack {
  return {
    id: t.id,
    title: t.title,
    title_short: t.title_short,
    readable: t.readable,
    preview: t.preview,
    link: t.link,
    rank: t.rank,
    artist: { id: t.artist.id, name: t.artist.name },
    album: {
      id: t.album.id,
      title: t.album.title,
      cover_medium: t.album.cover_medium,
      cover_big: t.album.cover_big,
    },
  };
}
