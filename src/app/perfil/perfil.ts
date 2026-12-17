import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BotonGoogle } from '../core/auth/boton-google';
import { Perfil as DatosPerfil, Sesion } from '../core/auth/sesion';

type Pantalla = 'cargando' | 'ingresar' | 'cuenta';

/** Cuenta opcional (con Google) y datos del jugador. Se carga diferido (ruta /perfil). */
@Component({
  selector: 'app-perfil',
  imports: [RouterLink, BotonGoogle],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  protected readonly sesion = inject(Sesion);

  protected readonly pantalla = signal<Pantalla>('cargando');
  protected readonly perfil = signal<DatosPerfil | null>(null);
  protected readonly nombre = signal('');
  protected readonly error = signal('');
  protected readonly guardado = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      // Acá sí cargamos Supabase siempre: también procesa la vuelta de Google (?code=…).
      await this.sesion.conectar();
      await this.mostrar();
    } catch (e) {
      this.mostrarError(e);
      this.pantalla.set('ingresar');
    }
  }

  protected async guardarNombre(ev: Event): Promise<void> {
    ev.preventDefault();
    const nombre = this.nombre().trim();
    if (!nombre) return;
    this.error.set('');
    try {
      await this.sesion.cambiarNombre(nombre);
      this.guardado.set(true);
      setTimeout(() => this.guardado.set(false), 2000);
    } catch (e) {
      this.mostrarError(e);
    }
  }

  protected async salir(): Promise<void> {
    await this.sesion.cerrarSesion();
    this.perfil.set(null);
    this.pantalla.set('ingresar');
  }

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  private async mostrar(): Promise<void> {
    if (!this.sesion.conCuenta()) {
      this.pantalla.set('ingresar');
      return;
    }
    const perfil = await this.sesion.perfil();
    this.perfil.set(perfil);
    // Si todavía no eligió un nombre visible, le sugiere el de Google.
    this.nombre.set(perfil?.nombre ?? this.sesion.usuario()?.nombre ?? '');
    this.pantalla.set('cuenta');
  }

  private mostrarError(e: unknown): void {
    this.error.set(e instanceof Error ? e.message : 'Algo salió mal. Probá de nuevo.');
  }
}
