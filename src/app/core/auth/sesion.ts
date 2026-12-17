import { Injectable, computed, inject, signal } from '@angular/core';
import type { User } from '@supabase/supabase-js';
import { CLAVE_SESION, Supabase } from '../supabase/supabase';

export interface Usuario {
  id: string;
  email: string | null;
  /** Nombre y foto de la cuenta de Google (si entró con Google). */
  nombre: string | null;
  foto: string | null;
  /** Sesión anónima: juega sin cuenta, pero puede pasarla a una cuenta sin perder nada. */
  anonimo: boolean;
}

export interface Perfil {
  nombre: string | null;
  rol: 'jugador' | 'admin';
  racha_actual: number;
  mejor_racha: number;
  ultima_fecha: string | null;
}

/** ¿Hay que cargar Supabase al arrancar? Solo si ya hay sesión o se vuelve de ingresar con Google. */
export function haySesionPendiente(almacen: Pick<Storage, 'getItem'>, url: string): boolean {
  return !!almacen.getItem(CLAVE_SESION) || new URL(url).searchParams.has('code');
}

/** Sesión del jugador con Supabase Auth. Jugar no la necesita: es opcional. */
@Injectable({ providedIn: 'root' })
export class Sesion {
  private readonly supabase = inject(Supabase);

  readonly usuario = signal<Usuario | null>(null);
  /** true mientras no se sabe si hay sesión (para no mostrar "Ingresar" de más). */
  readonly cargando = signal(false);
  readonly conCuenta = computed(() => !!this.usuario() && !this.usuario()!.anonimo);

  private lista: Promise<void> | null = null;

  /** Arranca la sesión si hay algo guardado; si no, no descarga nada. */
  iniciar(): Promise<void> {
    if (haySesionPendiente(localStorage, location.href)) return this.conectar();
    return Promise.resolve();
  }

  /** Carga Supabase y queda escuchando los cambios de sesión. */
  conectar(): Promise<void> {
    this.lista ??= (async () => {
      this.cargando.set(true);
      const sb = await this.supabase.obtener();
      sb.auth.onAuthStateChange((_evento, sesion) => this.usuario.set(aUsuario(sesion?.user)));
      const { data } = await sb.auth.getSession();
      this.usuario.set(aUsuario(data.session?.user));
      this.cargando.set(false);
    })();
    return this.lista;
  }

  /**
   * Ingreso (y alta, la primera vez) con Google. Va a la página de Google y vuelve a esta
   * misma pantalla con `?code=…`; ahí `iniciar()` termina de abrir la sesión.
   */
  async ingresarConGoogle(): Promise<void> {
    const sb = await this.supabase.obtener();
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}${location.pathname}` },
    });
    if (error) throw traducir(error);
  }

  /** Mail y contraseña: solo para el admin (cuenta creada a mano en Supabase). */
  async ingresarConContrasena(email: string, contrasena: string): Promise<void> {
    await this.conectar();
    const sb = await this.supabase.obtener();
    const { data, error } = await sb.auth.signInWithPassword({ email, password: contrasena });
    if (error) throw traducir(error);
    this.usuario.set(aUsuario(data.user));
  }

  /** Crea una sesión anónima si no hay ninguna (para guardar progreso sin cuenta). */
  async asegurarSesion(): Promise<Usuario> {
    await this.conectar();
    const actual = this.usuario();
    if (actual) return actual;
    const sb = await this.supabase.obtener();
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) throw traducir(error);
    const usuario = aUsuario(data.user)!;
    this.usuario.set(usuario);
    return usuario;
  }

  async cerrarSesion(): Promise<void> {
    const sb = await this.supabase.obtener();
    await sb.auth.signOut();
    this.usuario.set(null);
  }

  /** El perfil del usuario actual (nombre, rol, racha), o null si no hay sesión. */
  async perfil(): Promise<Perfil | null> {
    await this.conectar();
    if (!this.usuario()) return null;
    const sb = await this.supabase.obtener();
    const { data, error } = await sb
      .from('perfiles')
      .select('nombre, rol, racha_actual, mejor_racha, ultima_fecha')
      .maybeSingle<Perfil>();
    if (error) throw traducir(error);
    return data;
  }

  async cambiarNombre(nombre: string): Promise<void> {
    const usuario = this.usuario();
    if (!usuario) return;
    const sb = await this.supabase.obtener();
    const { error } = await sb.from('perfiles').update({ nombre }).eq('id', usuario.id);
    if (error) throw traducir(error);
  }
}

function aUsuario(user: User | null | undefined): Usuario | null {
  if (!user) return null;
  const datos = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? null,
    nombre: datos['full_name'] ?? datos['name'] ?? null,
    foto: datos['avatar_url'] ?? datos['picture'] ?? null,
    anonimo: !!user.is_anonymous,
  };
}

function traducir(error: { message: string; code?: string; status?: number }): Error {
  if (error.status === 429) return new Error('Demasiados intentos seguidos. Probá en un rato.');
  if (error.code === 'invalid_credentials') return new Error('Mail o contraseña incorrectos.');
  return new Error(error.message);
}

/**
 * Si Google o Supabase devolvieron un error al volver del ingreso (`?error=…`), el mensaje
 * para mostrar; si no, null. Cancelar en la pantalla de Google también vuelve con error.
 */
export function errorAlVolver(url: string): string | null {
  const params = new URL(url).searchParams;
  if (!params.has('error')) return null;
  return params.get('error') === 'access_denied'
    ? 'Cancelaste el ingreso con Google.'
    : 'No pudimos ingresarte con Google. Probá de nuevo.';
}
