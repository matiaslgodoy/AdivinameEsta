import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL, Supabase } from '../supabase/supabase';
import { TemaAGuardar, TemaDelDia, TemasDelDiaRepo } from './temas-del-dia';

/** Fila de `temas_del_dia` tal como viene de la base. */
interface Fila {
  fecha: string;
  orden: number;
  deezer_track_id: number;
  titulo: string;
  artista: string;
  anio: number | null;
  dificultad: number | null;
}

/** `TemasDelDiaRepo` sobre Supabase. Qué se puede leer y escribir lo decide RLS. */
@Injectable({ providedIn: 'root' })
export class SupabaseTemasDelDia implements TemasDelDiaRepo {
  private readonly supabase = inject(Supabase);

  /**
   * Con `fetch` directo a la API REST y la clave pública: así el juego no descarga
   * supabase-js (~230 kB) solo para leer 3 filas. RLS deja leer hasta el día de hoy.
   */
  async delDia(fecha: string): Promise<TemaDelDia[]> {
    const url = new URL(`${SUPABASE_URL}/rest/v1/temas_del_dia`);
    url.searchParams.set('select', 'fecha,orden,deezer_track_id,titulo,artista,anio,dificultad');
    url.searchParams.set('fecha', `eq.${fecha}`);
    url.searchParams.set('order', 'orden');
    const respuesta = await fetch(url, { headers: { apikey: SUPABASE_CLAVE_PUBLICA } });
    if (!respuesta.ok)
      throw new Error(`No se pudieron leer los temas del día (${respuesta.status})`);
    return ((await respuesta.json()) as Fila[]).map(aTemaDelDia);
  }

  async listar(desde: string, hasta: string): Promise<TemaDelDia[]> {
    const sb = await this.supabase.obtener();
    const { data, error } = await sb
      .from('temas_del_dia')
      .select('fecha, orden, deezer_track_id, titulo, artista, anio, dificultad')
      .gte('fecha', desde)
      .lte('fecha', hasta)
      .order('fecha')
      .order('orden')
      .returns<Fila[]>();
    if (error) throw new Error(error.message);
    return data.map(aTemaDelDia);
  }

  async guardar(fecha: string, temas: readonly TemaAGuardar[]): Promise<void> {
    const sb = await this.supabase.obtener();
    const { error } = await sb.rpc('guardar_temas_del_dia', {
      p_fecha: fecha,
      p_temas: temas.map((t) => ({
        deezer_track_id: t.deezerTrackId,
        titulo: t.titulo,
        artista: t.artista,
        anio: t.anio,
        dificultad: t.dificultad,
      })),
    });
    if (error) throw new Error(error.message);
  }
}

function aTemaDelDia(f: Fila): TemaDelDia {
  return {
    fecha: f.fecha,
    orden: f.orden,
    deezerTrackId: f.deezer_track_id,
    titulo: f.titulo,
    artista: f.artista,
    anio: f.anio,
    dificultad: f.dificultad,
  };
}
