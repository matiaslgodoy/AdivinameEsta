import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BotonGoogle } from './boton-google';
import { Sesion, errorAlVolver } from './sesion';

/**
 * Botón redondo con el usuario arriba a la derecha. Sin cuenta, el menú ofrece "Ingresar"
 * (abre un diálogo con "Ingresar con Google"); con cuenta, "Mi perfil" y "Cerrar sesión".
 */
@Component({
  selector: 'app-menu-usuario',
  imports: [RouterLink, BotonGoogle],
  host: {
    '(document:click)': 'alClickAfuera($event)',
    '(document:keydown.escape)': 'abierto.set(false)',
  },
  template: `
    <button
      type="button"
      class="avatar"
      [attr.aria-label]="sesion.conCuenta() ? 'Tu cuenta' : 'Ingresar'"
      aria-haspopup="menu"
      [attr.aria-expanded]="abierto()"
      (click)="abierto.set(!abierto())"
    >
      @if (sesion.usuario()?.foto; as foto) {
        <img [src]="foto" alt="" referrerpolicy="no-referrer" width="40" height="40" />
      } @else {
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
        </svg>
      }
    </button>

    @if (abierto()) {
      <div class="menu" role="menu">
        @if (sesion.conCuenta()) {
          <div class="quien">
            <strong>{{ sesion.usuario()?.nombre ?? 'Tu cuenta' }}</strong>
            <small>{{ sesion.usuario()?.email }}</small>
          </div>
          <a role="menuitem" routerLink="/perfil" (click)="abierto.set(false)">Mi perfil</a>
          <button role="menuitem" type="button" (click)="salir()">Cerrar sesión</button>
        } @else {
          <button role="menuitem" type="button" class="ingresar" (click)="abrirDialogo()">
            <span class="icono">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
              </svg>
            </span>
            <strong>Ingresar</strong>
            <svg class="flecha" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4" />
            </svg>
          </button>
        }
      </div>
    }

    <dialog #dialogo aria-labelledby="titulo-ingresar" (click)="alClickEnDialogo($event)">
      <button type="button" class="cerrar" aria-label="Cerrar" (click)="dialogo.close()">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <h2 id="titulo-ingresar">Ingresar</h2>
      <ul>
        @for (ventaja of ventajas; track ventaja) {
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M8 12.5l2.5 2.5L16 9.5" />
            </svg>
            {{ ventaja }}
          </li>
        }
      </ul>
      <app-boton-google />
      @if (errorRetorno()) {
        <p class="error" role="alert">{{ errorRetorno() }}</p>
      }
    </dialog>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      overflow: hidden;
      border-radius: 50%;
      border: 1px solid var(--borde);
      background: var(--tarjeta);
      color: var(--texto);
    }
    .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .menu {
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      z-index: 20;
      min-width: 240px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px;
      border: 1px solid var(--borde);
      border-radius: 16px;
      background: var(--menu);
      box-shadow: var(--superficie-sombra);
      text-align: left;
    }
    .menu > a,
    .menu > button {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 10px 12px;
      border-radius: 10px;
      background: transparent;
      color: var(--texto);
      text-decoration: none;
    }
    .menu > a:hover,
    .menu > button:hover {
      background: var(--menu-hover);
      filter: none;
    }
    .icono {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--menu-hover);
    }
    .flecha {
      margin-left: auto;
      color: var(--suave);
    }
    .quien {
      display: flex;
      flex-direction: column;
      padding: 8px 12px 10px;
      border-bottom: 1px solid var(--borde);
      margin-bottom: 4px;
    }
    .quien small {
      color: var(--suave);
      overflow-wrap: anywhere;
    }
    dialog {
      width: min(440px, calc(100vw - 32px));
      padding: 28px 24px 24px;
      border: 1px solid var(--borde);
      border-radius: 18px;
      background: var(--menu);
      color: var(--texto);
      box-shadow: var(--superficie-sombra);
    }
    dialog[open] {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 0.6);
      backdrop-filter: blur(2px);
    }
    h2 {
      margin: 0;
      text-align: center;
      font-size: 2rem;
    }
    ul {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 0;
      padding: 16px;
      list-style: none;
      border-radius: 12px;
      background: var(--campo);
    }
    li {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    li svg {
      flex: none;
      color: var(--ok);
    }
    .cerrar {
      position: absolute;
      top: 10px;
      right: 10px;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      padding: 0;
      background: transparent;
      color: var(--suave);
    }
    .cerrar:hover {
      color: var(--texto);
    }
    .error {
      margin: 0;
      color: var(--mal);
      text-align: center;
    }
  `,
})
export class MenuUsuario {
  protected readonly sesion = inject(Sesion);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly abierto = signal(false);
  protected readonly errorRetorno = signal<string | null>(null);
  protected readonly ventajas = [
    'Guardá tu racha en tu cuenta',
    'Seguí jugando desde cualquier dispositivo',
    'Sin contraseñas: entrás con Google',
  ];

  constructor() {
    afterNextRender(() => {
      // Si se volvió de Google con un error (o se canceló), lo muestra y limpia la URL.
      const error = errorAlVolver(location.href);
      if (!error) return;
      history.replaceState(history.state, '', location.pathname);
      this.errorRetorno.set(error);
      this.dialogo().nativeElement.showModal();
    });
  }

  protected abrirDialogo(): void {
    this.abierto.set(false);
    this.errorRetorno.set(null);
    this.dialogo().nativeElement.showModal();
  }

  protected async salir(): Promise<void> {
    this.abierto.set(false);
    await this.sesion.cerrarSesion();
  }

  protected alClickAfuera(ev: MouseEvent): void {
    if (this.abierto() && !this.host.nativeElement.contains(ev.target as Node)) {
      this.abierto.set(false);
    }
  }

  /** Un click en el fondo oscuro (fuera de la caja) cierra el diálogo. */
  protected alClickEnDialogo(ev: MouseEvent): void {
    const dialogo = this.dialogo().nativeElement;
    // Solo cuenta el click sobre el propio <dialog> (fondo o borde), no el de sus botones.
    if (ev.target !== dialogo) return;
    const caja = dialogo.getBoundingClientRect();
    const adentro =
      ev.clientX >= caja.left &&
      ev.clientX <= caja.right &&
      ev.clientY >= caja.top &&
      ev.clientY <= caja.bottom;
    if (!adentro) dialogo.close();
  }
}
