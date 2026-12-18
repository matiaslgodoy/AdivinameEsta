import { Component, afterNextRender, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuUsuario } from '../core/auth/menu-usuario';
import { DialogoReglas } from '../core/ui/dialogo-reglas';
import { PROGRESO_DIARIO } from './progreso-diario';
import { Mate } from '../core/marca/mate';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { Buscador } from './buscador/buscador';
import { CatalogoJuego } from './catalogo-juego';
import { Ficha } from './ficha/ficha';
import { Intentos } from './intentos/intentos';
import { PartidaStore } from './partida.store';
import { Pestanas } from './pestanas/pestanas';
import { DURACION_TOTAL, PASOS, RONDAS } from './reglas';
import { Reproductor } from './reproductor/reproductor';
import { Resultados } from './resultados/resultados';
import { Revelado } from './revelado/revelado';
import { RondaJugada } from './ronda-jugada/ronda-jugada';
import { SegundosPipe } from './segundos.pipe';

/** Página del juego: arma la pantalla según el estado de la partida. */
@Component({
  selector: 'app-juego',
  imports: [
    RouterLink,
    Mate,
    Buscador,
    Ficha,
    Intentos,
    Reproductor,
    Resultados,
    Revelado,
    Pestanas,
    RondaJugada,
    MenuUsuario,
    DialogoReglas,
    SegundosPipe,
  ],
  providers: [PartidaStore],
  templateUrl: './juego.html',
  styleUrl: './juego.css',
})
export class Juego {
  protected readonly partida = inject(PartidaStore);
  protected readonly player = inject(ClipPlayerService);
  protected readonly catalogo = inject(CatalogoJuego);

  /** El catálogo baja mientras ya se escucha el primer tema: el buscador avisa si falta. */
  protected readonly estadoCatalogo = computed(() =>
    this.catalogo.cargado() ? 'listo' : this.catalogo.fallo() ? 'fallo' : 'cargando',
  );

  protected readonly PASOS = PASOS;
  protected readonly RONDAS = RONDAS;
  protected readonly DURACION_TOTAL = DURACION_TOTAL;

  /** Se muestran las pestañas de canciones mientras juega y al terminar. */
  protected readonly conPestanas = computed(() =>
    ['jugando', 'revelado', 'fin'].includes(this.partida.estado()),
  );
  /** Ronda en juego (0, 1, 2), o null si ya terminó la partida. */
  protected readonly enCurso = computed(() =>
    this.partida.estado() === 'fin' ? null : this.partida.ronda() - 1,
  );
  /** Canción ya jugada que está mirando; null = la actual (o el resumen). Vuelve a null al cambiar de ronda. */
  protected readonly vista = linkedSignal<number | null>(() => {
    this.partida.ronda();
    this.partida.estado();
    return null;
  });
  protected readonly resultadoVisto = computed(() => {
    const i = this.vista();
    return i === null ? null : (this.partida.resultados()[i] ?? null);
  });

  private readonly progreso = inject(PROGRESO_DIARIO);

  protected recargarCatalogo(): void {
    this.catalogo.cargar().catch((e) => console.warn('No se pudo cargar el catálogo', e));
  }
  private readonly reglas = viewChild.required(DialogoReglas);

  protected readonly rondasJugadas = computed(() => this.partida.resultados().length);
  protected readonly botonReglas = computed(() => {
    if (this.partida.estado() === 'fin') return 'Ver resultado';
    return this.partida.empezada() ? 'Seguir jugando' : '¡Arrancar!';
  });

  constructor() {
    // La partida arranca sola: mientras lee las reglas, detrás ya se carga el primer tema.
    // (El audio no suena hasta que toque play.)
    void this.partida.empezar();
    afterNextRender(() => {
      if (!this.progreso.reglasOcultas()) this.abrirReglas();
    });
  }

  protected abrirReglas(): void {
    this.reglas().abrir(this.progreso.reglasOcultas());
  }

  protected reglasCerradas(noVolverAVer: boolean): void {
    this.progreso.ocultarReglas(noVolverAVer);
  }

  protected verCancion(ronda: number | null): void {
    // Al irse a mirar otra canción, se pausa el fragmento que estaba sonando.
    if (ronda !== null && this.player.sonando()) this.player.detener(false);
    this.vista.set(ronda);
  }
}
