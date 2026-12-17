import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuUsuario } from '../core/auth/menu-usuario';
import { Mate } from '../core/marca/mate';
import { JUEGOS } from './juegos';

/** Portada: la marca arriba y una tarjeta por juego en una grilla que se acomoda sola. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, NgComponentOutlet, MenuUsuario, Mate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  protected readonly juegos = JUEGOS;
}
