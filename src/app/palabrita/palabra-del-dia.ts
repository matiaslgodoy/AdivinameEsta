import { InjectionToken, inject } from '@angular/core';
import { Sesion } from '../core/auth/sesion';
import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL, Supabase } from '../core/supabase/supabase';

/** De dónde sale la palabra de cada día y dónde se guardan las partidas de Palabrita. */
export interface PalabraDelDiaRepo {
  /** La palabra de ese día (normalizada), o null si el admin no cargó ninguna. */
  delDia(fecha: string): Promise<string | null>;
  /** Guarda la partida terminada (una por día; si ya estaba, no cambia nada). Suma la racha. */
  guardarPartida(fecha: string, intentos: readonly string[]): Promise<void>;
}

/** Una palabra ya cargada para un día. */
export interface PalabraGuardada {
  fecha: string;
  palabra: string;
}

/** Lo que usa el backoffice para elegir las palabras (aparte, así el juego no lo ve). */
export interface AgendaPalabras {
  /** Las palabras cargadas entre esas fechas (inclusive), por fecha. */
  listar(desde: string, hasta: string): Promise<PalabraGuardada[]>;
  /** Carga o cambia la palabra de un día (ya normalizada); con null la saca. Solo admin. */
  guardar(fecha: string, palabra: string | null): Promise<void>;
}

/**
 * `PalabraDelDiaRepo` y `AgendaPalabras` sobre Supabase. Leer va con `fetch` a la API REST (sin supabase-js:
 * la pantalla abre más rápido); guardar necesita sesión y, si no hay, crea una anónima.
 */
export class SupabasePalabraDelDia implements PalabraDelDiaRepo, AgendaPalabras {
  private readonly sesion = inject(Sesion);
  private readonly supabase = inject(Supabase);

  async delDia(fecha: string): Promise<string | null> {
    const url = new URL(`${SUPABASE_URL}/rest/v1/palabras_del_dia`);
    url.searchParams.set('select', 'palabra');
    url.searchParams.set('fecha', `eq.${fecha}`);
    const respuesta = await fetch(url, { headers: { apikey: SUPABASE_CLAVE_PUBLICA } });
    if (!respuesta.ok) throw new Error(`No se pudo leer la palabra del día (${respuesta.status})`);
    const filas = (await respuesta.json()) as { palabra: string }[];
    return filas[0]?.palabra ?? null;
  }

  async guardarPartida(fecha: string, intentos: readonly string[]): Promise<void> {
    await this.sesion.asegurarSesion();
    const sb = await this.supabase.obtener();
    const { error } = await sb.rpc('guardar_partida_palabra', {
      p_fecha: fecha,
      p_intentos: intentos,
    });
    if (error) throw new Error(error.message);
  }

  async listar(desde: string, hasta: string): Promise<PalabraGuardada[]> {
    const sb = await this.supabase.obtener();
    const { data, error } = await sb
      .from('palabras_del_dia')
      .select('fecha, palabra')
      .gte('fecha', desde)
      .lte('fecha', hasta)
      .order('fecha')
      .returns<PalabraGuardada[]>();
    if (error) throw new Error(error.message);
    return data;
  }

  async guardar(fecha: string, palabra: string | null): Promise<void> {
    const sb = await this.supabase.obtener();
    const { error } = await sb.rpc('guardar_palabra_del_dia', {
      p_fecha: fecha,
      p_palabra: palabra,
    });
    if (error) throw new Error(error.message);
  }
}

export const PALABRA_DEL_DIA = new InjectionToken<PalabraDelDiaRepo>('PalabraDelDiaRepo', {
  providedIn: 'root',
  factory: () => new SupabasePalabraDelDia(),
});

export const AGENDA_PALABRAS = new InjectionToken<AgendaPalabras>('AgendaPalabras', {
  providedIn: 'root',
  factory: () => new SupabasePalabraDelDia(),
});
