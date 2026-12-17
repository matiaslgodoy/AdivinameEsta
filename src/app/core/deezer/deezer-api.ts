import { HttpClient } from '@angular/common/http';
import { Injectable, inject, isDevMode } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SUPABASE_URL } from '../supabase/supabase';
import { DeezerError, DeezerList } from './deezer-tipos';

/**
 * Cliente HTTP de la API pública de Deezer (sin login).
 * La API no permite llamadas directas desde el navegador (CORS), así que pasa por un proxy:
 * en local el de `ng serve` (/deezer → https://api.deezer.com); publicado, la Edge Function
 * `deezer` de Supabase, que además cachea las respuestas (ver supabase/functions/deezer).
 *
 * Se encarga solo de la cuota: Deezer permite ~50 consultas cada 5 s por IP.
 */
@Injectable({ providedIn: 'root' })
export class DeezerApi {
  private readonly http = inject(HttpClient);
  private readonly base = isDevMode() ? '/deezer' : `${SUPABASE_URL}/functions/v1/deezer`;

  // Nos quedamos en 40 por ventana para tener margen.
  private static readonly MAX_POR_VENTANA = 40;
  private static readonly VENTANA_MS = 5000;
  private readonly marcas: number[] = [];

  /** Una consulta que devuelve un objeto (ej. /track/{id}). */
  pedir<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    return this.conReintentos<T>(path, params);
  }

  /** Una consulta que devuelve una lista (`data`). */
  async listar<T>(path: string, params: Record<string, string | number> = {}): Promise<T[]> {
    const res = await this.conReintentos<DeezerList<T>>(path, params);
    return res.data ?? [];
  }

  /** Espera hasta que haya lugar en la ventana de 5 s. */
  private async turno(): Promise<void> {
    for (;;) {
      const ahora = Date.now();
      while (this.marcas.length && ahora - this.marcas[0] > DeezerApi.VENTANA_MS) {
        this.marcas.shift();
      }
      if (this.marcas.length < DeezerApi.MAX_POR_VENTANA) {
        this.marcas.push(ahora);
        return;
      }
      await esperar(DeezerApi.VENTANA_MS - (ahora - this.marcas[0]) + 50);
    }
  }

  /** Respeta el límite y reintenta si Deezer igual corta por cuota (código 4). */
  private async conReintentos<T>(
    path: string,
    params: Record<string, string | number>,
  ): Promise<T> {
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
}

function esperar(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
