import { Injectable, inject } from '@angular/core';
import {
  Artista,
  Catalogo,
  CatalogoMusical,
  DetalleTema,
  Tema,
} from '../catalogo/catalogo-musical';
import { CatalogoCompacto, compactar, expandir } from '../catalogo/compactar';
import { guardarCache, leerCache } from '../util/cache-local';
import { limpiarTitulo } from '../util/normalize';
import { DeezerApi } from './deezer-api';
import { DeezerArtist, DeezerTrack, DeezerTrackDetalle } from './deezer-tipos';
import { elegirArtista } from './elegir-artista';

/** Cuántas consultas se lanzan juntas al armar el catálogo (para no pasarse de la cuota). */
const TANDA = 5;

const CLAVE_CACHE = 'adiviname-esta:catalogo:v6';
/** Versiones viejas de la caché que se borran para liberar lugar en localStorage. */
const CLAVES_VIEJAS = [
  'adiviname-esta:catalogo:v4',
  'adiviname-esta:catalogo:v5',
  'adiviname-esta:catalogo-publicado:v1',
];
const DURACION_CACHE_MS = 24 * 60 * 60 * 1000;

interface CatalogoGuardado extends CatalogoCompacto {
  /** La lista de bandas con la que se armó, para invalidar si cambia. */
  nombres: string[];
}

/** `CatalogoMusical` con la API pública de Deezer. */
@Injectable({ providedIn: 'root' })
export class DeezerCatalogo implements CatalogoMusical {
  private readonly api = inject(DeezerApi);

  /**
   * Bandas de la lista + sus temas populares. Se guarda 24 h en localStorage para que
   * recargar la página no vuelva a hacer ~60 consultas. Los previews se piden frescos
   * con `detalleTema` (las URLs de audio vencen).
   */
  async cargarCatalogo(
    nombres: readonly string[],
    { fresco = false }: { fresco?: boolean } = {},
  ): Promise<Catalogo> {
    const guardado = fresco ? null : leerCache<CatalogoGuardado>(CLAVE_CACHE, DURACION_CACHE_MS);
    if (guardado && mismaLista(guardado.nombres, nombres)) return expandir(guardado);

    const artistas = await enTandas(nombres, (n) => this.buscarArtista(n));
    const ids = [...new Set(artistas.map((a) => a.id))];
    const temas = (await enTandas(ids, (id) => this.temasPopulares(id))).flat();
    borrarCachesViejas();
    guardarCache<CatalogoGuardado>(CLAVE_CACHE, {
      nombres: [...nombres],
      ...compactar({ artistas, temas }),
    });
    return { artistas, temas };
  }

  async detalleTema(id: number): Promise<DetalleTema> {
    const t = await this.api.pedir<DeezerTrackDetalle>(`/track/${id}`);
    return { preview: t.preview, fechaLanzamiento: t.release_date, tema: aTema(t) };
  }

  /** Busca la banda en Deezer y elige el perfil correcto (ver `elegirArtista`). */
  private async buscarArtista(nombre: string): Promise<Artista | null> {
    const lista = await this.api.listar<DeezerArtist>('/search/artist', { q: nombre, limit: 5 });
    const artista = elegirArtista(nombre, lista);
    return artista ? aArtista(artista) : null;
  }

  /**
   * Temas más escuchados de la banda que tienen preview disponible: los 100 que da Deezer
   * (su tope para el top de un artista), así el buscador cubre bastante más que los clásicos.
   * El top de Deezer incluye colaboraciones de otros artistas (ej. "Lamento Boliviano"
   * de Hombres G en el de Los Enanitos Verdes): nos quedamos solo con los de la banda.
   */
  private async temasPopulares(artistId: number): Promise<Tema[]> {
    const temas = await this.api.listar<DeezerTrack>(`/artist/${artistId}/top`, { limit: 100 });
    return temas.filter((t) => t.readable && !!t.preview && t.artist.id === artistId).map(aTema);
  }
}

function borrarCachesViejas(): void {
  try {
    for (const clave of CLAVES_VIEJAS) localStorage.removeItem(clave);
  } catch {
    /* localStorage bloqueado: no importa */
  }
}

function mismaLista(guardados: readonly string[], pedidos: readonly string[]): boolean {
  return guardados.length === pedidos.length && pedidos.every((n) => guardados.includes(n));
}

/** Resuelve de a `TANDA` a la vez. Los que fallan o no existen se descartan. */
async function enTandas<E, R>(
  entradas: readonly E[],
  pedir: (e: E) => Promise<R | null>,
): Promise<R[]> {
  const resultado: R[] = [];
  for (let i = 0; i < entradas.length; i += TANDA) {
    const tanda = await Promise.all(
      entradas.slice(i, i + TANDA).map((e) => pedir(e).catch(() => null)),
    );
    for (const r of tanda) if (r !== null) resultado.push(r);
  }
  return resultado;
}

function aArtista(a: DeezerArtist): Artista {
  return { id: a.id, nombre: a.name, fans: a.nb_fan ?? 0 };
}

function aTema(t: DeezerTrack): Tema {
  return {
    id: t.id,
    // Deezer mezcla la versión en el título ("… Remasterizado 2007"): mostramos el tema limpio.
    titulo: limpiarTitulo(t.title),
    artista: { id: t.artist.id, nombre: t.artist.name },
    album: { titulo: t.album.title, tapa: t.album.cover_medium, tapaGrande: t.album.cover_big },
    link: t.link,
    preview: t.preview,
    popularidad: t.rank,
  };
}
