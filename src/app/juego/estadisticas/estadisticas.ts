import { InjectionToken, inject } from '@angular/core';
import { Sesion } from '../../core/auth/sesion';
import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL, Supabase } from '../../core/supabase/supabase';
import { PUNTOS } from '../reglas';

/** Cómo le fue a un tema del día: cuántos lo sacaron en cada intento y cuántos no. */
export interface EstadisticaTema {
  /** 1 … 3, el orden del tema en la partida. */
  orden: number;
  /** aciertos[i] = cuántos lo sacaron en el intento i (0 = primer fragmento). */
  aciertos: number[];
  noSalio: number;
}

/** Cómo le fue a la gente con los temas de un día. */
export interface EstadisticasDelDia {
  jugadores: number;
  /** puntos[i] = cuántos hicieron i × 20 puntos (0 … 300). */
  puntos: number[];
  temas: EstadisticaTema[];
}

/** Dónde se guardan las partidas y se leen los resultados de todos. */
export interface EstadisticasRepo {
  /** Guarda la partida del jugador (una por día; si ya estaba, no cambia nada). */
  guardarPartida(fecha: string, intentos: readonly (number | null)[]): Promise<void>;
  delDia(fecha: string): Promise<EstadisticasDelDia>;
}

/** Lo que devuelve la función `estadisticas_del_dia` de la base. */
interface Respuesta {
  jugadores: number;
  puntos: number[];
  temas: { orden: number; aciertos: number[]; no_salio: number }[];
}

/**
 * `EstadisticasRepo` sobre Supabase. Guardar necesita sesión: si no hay, crea una anónima
 * (se juega sin cuenta igual). Leer va con `fetch` a la API REST, sin supabase-js.
 */
export class SupabaseEstadisticas implements EstadisticasRepo {
  private readonly sesion = inject(Sesion);
  private readonly supabase = inject(Supabase);

  async guardarPartida(fecha: string, intentos: readonly (number | null)[]): Promise<void> {
    await this.sesion.asegurarSesion();
    const sb = await this.supabase.obtener();
    const { error } = await sb.rpc('guardar_partida', { p_fecha: fecha, p_intentos: intentos });
    if (error) throw new Error(error.message);
  }

  async delDia(fecha: string): Promise<EstadisticasDelDia> {
    const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/rpc/estadisticas_del_dia`, {
      method: 'POST',
      headers: { apikey: SUPABASE_CLAVE_PUBLICA, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_fecha: fecha }),
    });
    if (!respuesta.ok) throw new Error(`No se pudieron leer los resultados (${respuesta.status})`);
    const datos = (await respuesta.json()) as Respuesta;
    return {
      jugadores: datos.jugadores,
      puntos: datos.puntos,
      temas: datos.temas.map((t) => ({ orden: t.orden, aciertos: t.aciertos, noSalio: t.no_salio })),
    };
  }
}

export const ESTADISTICAS = new InjectionToken<EstadisticasRepo>('EstadisticasRepo', {
  providedIn: 'root',
  factory: () => new SupabaseEstadisticas(),
});

/** Puntos que da cada casillero de `EstadisticasDelDia.puntos`. */
export const PASO_PUNTOS = PUNTOS[PUNTOS.length - 1];

/**
 * En qué "top" quedó quien hizo `mios` puntos: el % de jugadores que hicieron lo mismo o
 * más (como Songless). 100 si no hay nadie; con un decimal.
 */
export function porcentajeTop(puntos: readonly number[], mios: number): number {
  const total = puntos.reduce((a, b) => a + b, 0);
  if (!total) return 100;
  const igualOMas = puntos.reduce((a, cant, i) => a + (i * PASO_PUNTOS >= mios ? cant : 0), 0);
  return Math.round((igualOMas / total) * 1000) / 10;
}

/** Puntaje promedio del día (redondeado), o null si nadie jugó. */
export function promedioPuntos(puntos: readonly number[]): number | null {
  const total = puntos.reduce((a, b) => a + b, 0);
  if (!total) return null;
  return Math.round(puntos.reduce((a, cant, i) => a + cant * i * PASO_PUNTOS, 0) / total);
}

/**
 * En qué intento lo sacó la gente, en promedio (1 = primer fragmento), contando solo a
 * quienes lo sacaron; null si nadie.
 */
export function promedioIntento(tema: EstadisticaTema): number | null {
  const acertaron = tema.aciertos.reduce((a, b) => a + b, 0);
  if (!acertaron) return null;
  const suma = tema.aciertos.reduce((a, cant, i) => a + cant * (i + 1), 0);
  return Math.round((suma / acertaron) * 10) / 10;
}

/** % de la gente que sacó el tema (con o sin ayuda), redondeado. */
export function porcentajeAcierto(tema: EstadisticaTema): number {
  const acertaron = tema.aciertos.reduce((a, b) => a + b, 0);
  const total = acertaron + tema.noSalio;
  return total ? Math.round((acertaron / total) * 100) : 0;
}
