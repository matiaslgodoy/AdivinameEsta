import { Component } from '@angular/core';

/** Backoffice para elegir los temas de cada día. (Próximamente.) */
@Component({
  selector: 'app-admin',
  template: `
    <main class="tarjeta centro">
      <h1>Backoffice</h1>
      <p>Acá se van a elegir los temas de cada día.</p>
    </main>
  `,
  styles: `
    :host {
      display: block;
      max-width: 520px;
      margin: 24px auto;
      padding: 0 16px;
    }
  `,
})
export class Admin {}
