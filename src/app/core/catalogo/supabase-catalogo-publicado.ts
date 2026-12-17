import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL, Supabase } from '../supabase/supabase';
import { guardarCache, leerCache } from '../util/cache-local';
import { Artista } from './catalogo-musical';
import { CatalogoCompacto, TemaCompacto, compactar, expandir } from './compactar';
import { CatalogoPublicado, CatalogoPublicadoRepo } from './catalogo-publicado';

/** Copia local del catálogo (compacta): se revalida en cada carga mirando solo la fecha. */
const CLAVE_CACHE = 'adiviname-esta:catalogo-publicado:v2';
const DURACION_CACHE_MS = 30 * 24 * 60 * 60 * 1000;

interface Fila {
  bandas: string[];
  artistas: Artista[];
  /** En formato compacto (ver `compactar`): ~250 kB en vez de ~1,8 MB. */
  temas: TemaCompacto[];
  actualizado_en: string;
}

interface Guardado extends CatalogoCompacto {
  bandas: string[];
  actualizadoEn: string;
}

/** `CatalogoPublicadoRepo` sobre la tabla `catalogo` de Supabase (una sola fila). */
@Injectable({ providedIn: 'root' })
export class SupabaseCatalogoPublicado implements CatalogoPublicadoRepo {
  private readonly supabase = inject(Supabase);

  /**
   * Con `fetch` a la API REST (sin cargar supabase-js). Primero pide solo la fecha:
   * si coincide con la copia local, no vuelve a bajar el catálogo entero.
   */
  async leer(): Promise<CatalogoPublicado | null> {
    const [fila] = await this.consultar<Pick<Fila, 'actualizado_en'>>('actualizado_en');
    if (!fila) return null;

    const guardado = leerCache<Guardado>(CLAVE_CACHE, DURACION_CACHE_MS);
    if (guardado?.actualizadoEn === fila.actualizado_en) return aCatalogo(guardado);

    const [completa] = await this.consultar<Fila>('bandas,artistas,temas,actualizado_en');
    if (!completa) return null;
    const nuevo: Guardado = {
      bandas: completa.bandas,
      artistas: completa.artistas,
      temas: completa.temas,
      actualizadoEn: completa.actualizado_en,
    };
    guardarCache(CLAVE_CACHE, nuevo);
    return aCatalogo(nuevo);
  }

  async publicar(catalogo: Omit<CatalogoPublicado, 'actualizadoEn'>): Promise<string> {
    const sb = await this.supabase.obtener();
    const { data, error } = await sb
      .from('catalogo')
      .upsert({
        id: 1,
        bandas: catalogo.bandas,
        ...compactar(catalogo),
      })
      .select('actualizado_en')
      .single<Pick<Fila, 'actualizado_en'>>();
    if (error) throw new Error(error.message);
    return data.actualizado_en;
  }

  private async consultar<T>(columnas: string): Promise<T[]> {
    const url = new URL(`${SUPABASE_URL}/rest/v1/catalogo`);
    url.searchParams.set('select', columnas);
    url.searchParams.set('id', 'eq.1');
    const respuesta = await fetch(url, { headers: { apikey: SUPABASE_CLAVE_PUBLICA } });
    if (!respuesta.ok) throw new Error(`No se pudo leer el catálogo (${respuesta.status})`);
    return (await respuesta.json()) as T[];
  }
}

function aCatalogo(g: Guardado): CatalogoPublicado {
  return { bandas: g.bandas, actualizadoEn: g.actualizadoEn, ...expandir(g) };
}
