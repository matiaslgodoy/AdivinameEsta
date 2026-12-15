import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'oscuro' | 'claro';

/** Misma clave que usa el script de `index.html` para aplicar el tema antes de que cargue Angular. */
export const CLAVE_TEMA = 'adiviname-esta:tema';

/** Lee el tema guardado; si no hay, sigue la preferencia del sistema (por defecto, oscuro). */
export function temaInicial(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA);
    if (guardado === 'claro' || guardado === 'oscuro') return guardado;
  } catch {
    /* localStorage bloqueado */
  }
  return globalThis.matchMedia?.('(prefers-color-scheme: light)').matches ? 'claro' : 'oscuro';
}

/** Modo claro / oscuro: lo aplica como `data-tema` en `<html>` y lo recuerda en localStorage. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly documento = inject(DOCUMENT);
  readonly tema = signal<Tema>(temaInicial());

  constructor() {
    effect(() => {
      const tema = this.tema();
      this.documento.documentElement.dataset['tema'] = tema;
      try {
        localStorage.setItem(CLAVE_TEMA, tema);
      } catch {
        /* sin localStorage: el tema dura lo que la pestaña */
      }
    });
  }

  alternar(): void {
    this.tema.update((t) => (t === 'oscuro' ? 'claro' : 'oscuro'));
  }
}
