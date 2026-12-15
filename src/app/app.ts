import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BotonTema } from './core/tema/boton-tema';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BotonTema],
  template: `<app-boton-tema /><router-outlet />`,
})
export class App {}
