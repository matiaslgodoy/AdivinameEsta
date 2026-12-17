import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sesion } from '../core/auth/sesion';
import { Mate } from '../core/marca/mate';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { Buscador } from './buscador/buscador';
import { CatalogoJuego } from './catalogo-juego';
import { Ficha } from './ficha/ficha';
import { Intentos } from './intentos/intentos';
import { PartidaStore } from './partida.store';
import { DURACION_TOTAL, PASOS, RONDAS } from './reglas';
import { Reproductor } from './reproductor/reproductor';
import { Resultados } from './resultados/resultados';
import { Revelado } from './revelado/revelado';
import { SegundosPipe } from './segundos.pipe';

/** Página del juego: arma la pantalla según el estado de la partida. */
@Component({
  selector: 'app-juego',
  imports: [
    Mate,
    Buscador,
    Ficha,
    Intentos,
    Reproductor,
    Resultados,
    Revelado,
    RouterLink,
    SegundosPipe,
  ],
  providers: [PartidaStore],
  templateUrl: './juego.html',
  styleUrl: './juego.css',
})
export class Juego {
  protected readonly partida = inject(PartidaStore);
  protected readonly sesion = inject(Sesion);
  protected readonly player = inject(ClipPlayerService);
  protected readonly catalogo = inject(CatalogoJuego);

  protected readonly PASOS = PASOS;
  protected readonly RONDAS = RONDAS;
  protected readonly DURACION_TOTAL = DURACION_TOTAL;
}
