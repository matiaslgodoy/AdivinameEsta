import { Component, afterNextRender, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sesion } from './core/auth/sesion';
import { AvisoVersion } from './core/pwa/aviso-version';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AvisoVersion],
  template: `<router-outlet /><app-aviso-version />`,
})
export class App {
  constructor() {
    const sesion = inject(Sesion);
    // Después de pintar: si había una sesión guardada, la retoma (si no, no descarga nada).
    afterNextRender(() => void sesion.iniciar().catch(() => {}));
  }
}
