import { Injectable } from '@angular/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CONFIG_LOCAL } from '../config/config-local';

/**
 * Proyecto de Supabase. Salen de `.env` (ver `scripts/generar-config.mjs`): no están en el repo.
 * La clave es la publicable: va en el navegador; lo que protege es RLS.
 */
export const SUPABASE_URL = CONFIG_LOCAL.supabaseUrl;
export const SUPABASE_CLAVE_PUBLICA = CONFIG_LOCAL.supabaseClavePublica;

/** Dónde guarda supabase-js la sesión en localStorage. */
export const CLAVE_SESION = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

/**
 * Cliente de Supabase cargado a demanda: la librería pesa, así que solo se descarga
 * cuando hace falta (hay una sesión guardada, el jugador entra a su perfil, etc.).
 */
@Injectable({ providedIn: 'root' })
export class Supabase {
  private cliente: Promise<SupabaseClient> | null = null;

  obtener(): Promise<SupabaseClient> {
    this.cliente ??= import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_CLAVE_PUBLICA, {
        auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true },
      }),
    );
    return this.cliente;
  }
}
