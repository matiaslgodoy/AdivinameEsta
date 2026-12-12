import { Component } from '@angular/core';
import { Game } from './game/game';

@Component({
  selector: 'app-root',
  imports: [Game],
  template: `<app-game />`,
})
export class App {}
