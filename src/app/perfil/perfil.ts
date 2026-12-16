import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Perfil as DatosPerfil, Sesion } from '../core/auth/sesion';

type Pantalla = 'cargando' | 'ingresar' | 'mail-enviado' | 'cuenta';

/** Ingreso opcional con mail y datos del jugador. Se carga diferido (ruta /perfil). */
@Component({
  selector: 'app-perfil',
  imports: [RouterLink],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  protected readonly sesion = inject(Sesion);

  protected readonly pantalla = signal<Pantalla>('cargando');
  protected readonly perfil = signal<DatosPerfil | null>(null);
  protected readonly mail = signal('');
  protected readonly nombre = signal('');
  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly guardado = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      // Acá sí cargamos Supabase siempre: también procesa el link del mail (?code=…).
      await this.sesion.conectar();
      await this.mostrar();
    } catch (e) {
      this.mostrarError(e);
      this.pantalla.set('ingresar');
    }
  }

  protected async ingresar(ev: Event): Promise<void> {
    ev.preventDefault();
    const mail = this.mail().trim();
    if (!mail) return;
    this.error.set('');
    this.enviando.set(true);
    try {
      await this.sesion.ingresarConMail(mail);
      this.pantalla.set('mail-enviado');
    } catch (e) {
      this.mostrarError(e);
    } finally {
      this.enviando.set(false);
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
    this.nombre.set(perfil?.nombre ?? '');
    this.pantalla.set('cuenta');
  }

  private mostrarError(e: unknown): void {
    this.error.set(e instanceof Error ? e.message : 'Algo salió mal. Probá de nuevo.');
  }
}
