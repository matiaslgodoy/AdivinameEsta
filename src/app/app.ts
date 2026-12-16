import { Component, afterNextRender, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sesion } from './core/auth/sesion';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App {
  constructor() {
    const sesion = inject(Sesion);
    // Después de pintar: si había una sesión guardada, la retoma (si no, no descarga nada).
    afterNextRender(() => void sesion.iniciar().catch(() => {}));
  }
}
