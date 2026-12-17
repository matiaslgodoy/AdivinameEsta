import { Component, input, model, signal } from '@angular/core';

/**
 * Input de contraseña con un ojo al final para ver lo que se escribió. Con el texto a la
 * vista el ojo aparece tachado: tocándolo vuelve a ocultarse.
 */
@Component({
  selector: 'app-campo-contrasena',
  template: `
    <input
      [id]="idCampo()"
      [type]="visible() ? 'text' : 'password'"
      [attr.autocomplete]="autocompletar()"
      [placeholder]="placeholder()"
      [class.invalido]="invalido()"
      [attr.aria-invalid]="invalido()"
      [attr.aria-describedby]="describidoPor()"
      autocapitalize="off"
      spellcheck="false"
      [value]="valor()"
      (input)="valor.set($any($event.target).value)"
    />
    <button
      type="button"
      class="ojo"
      [attr.aria-label]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      [attr.aria-pressed]="visible()"
      [attr.aria-controls]="idCampo()"
      (click)="visible.set(!visible())"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        @if (visible()) {
          <line x1="3" y1="3" x2="21" y2="21" />
        }
      </svg>
    </button>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    input {
      width: 100%;
      padding: 12px 46px 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--borde);
      background: var(--campo);
      color: var(--texto);
      outline: none;
    }
    input:focus {
      border-color: var(--acento);
    }
    input.invalido {
      border-color: var(--mal);
    }
    .ojo {
      position: absolute;
      top: 50%;
      right: 6px;
      transform: translateY(-50%);
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--suave);
      cursor: pointer;
    }
    .ojo:hover,
    .ojo:focus-visible {
      color: var(--texto);
    }
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class CampoContrasena {
  /** id del input, para el `<label for>`. */
  readonly idCampo = input.required<string>();
  readonly valor = model('');
  readonly autocompletar = input<'current-password' | 'new-password'>('current-password');
  readonly placeholder = input('');
  readonly invalido = input(false);
  readonly describidoPor = input<string | null>(null);

  protected readonly visible = signal(false);
}
