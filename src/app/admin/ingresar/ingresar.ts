import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CampoContrasena } from '../../core/auth/campo-contrasena';
import { Sesion } from '../../core/auth/sesion';
import { errorDeContrasena, errorDeMail } from '../../core/auth/validar-credenciales';

/**
 * Ingreso al backoffice con mail y contraseña. Solo sirve para la cuenta admin (creada a mano
 * en Supabase): si entra otra cuenta, se le cierra la sesión.
 */
@Component({
  selector: 'app-ingresar-admin',
  imports: [RouterLink, CampoContrasena],
  templateUrl: './ingresar.html',
  styleUrl: '../../perfil/perfil.css',
})
export class IngresarAdmin implements OnInit {
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);

  protected readonly mail = signal('');
  protected readonly contrasena = signal('');
  protected readonly error = signal('');
  protected readonly enviando = signal(false);

  async ngOnInit(): Promise<void> {
    // Si ya es admin, directo al backoffice.
    try {
      await this.sesion.iniciar();
      if (this.sesion.usuario() && (await this.sesion.perfil())?.rol === 'admin') {
        await this.router.navigateByUrl('/admin');
      }
    } catch {
      // Sin base o sin sesión: se queda en el formulario.
    }
  }

  protected async ingresar(ev: Event): Promise<void> {
    ev.preventDefault();
    const mail = this.mail().trim();
    const invalido = errorDeMail(mail) ?? errorDeContrasena(this.contrasena());
    this.error.set(invalido ?? '');
    if (invalido) return;
    this.enviando.set(true);
    try {
      await this.sesion.ingresarConContrasena(mail, this.contrasena());
      if ((await this.sesion.perfil())?.rol !== 'admin') {
        await this.sesion.cerrarSesion();
        throw new Error('Esa cuenta no tiene permiso de administrador.');
      }
      await this.router.navigateByUrl('/admin');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Algo salió mal. Probá de nuevo.');
    } finally {
      this.contrasena.set('');
      this.enviando.set(false);
    }
  }

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }
}
