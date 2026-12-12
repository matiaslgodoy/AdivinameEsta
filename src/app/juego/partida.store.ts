import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { CATALOGO_MUSICAL, Tema } from '../core/catalogo/catalogo-musical';
import { CatalogoJuego } from './catalogo-juego';
import { Ficha, armarFicha } from './ficha/armar-ficha';
import { MODO_JUEGO } from './modos/modo-juego';
import {
  Intento,
  PASOS,
  RONDAS,
  Resultado,
  ULTIMO_PASO,
  claveTema,
  evaluarIntento,
  puntajeTotal,
  resultadoDeRonda,
  segundosDeSalto,
} from './reglas';

export type EstadoPartida = 'inicio' | 'cargando' | 'jugando' | 'revelado' | 'fin' | 'error';

/** Duración del preview completo de Deezer. */
const PREVIEW_COMPLETO = 30;

/** Estado y flujo de una partida. Se provee en el componente `Juego`. */
@Injectable()
export class PartidaStore {
  private readonly catalogo = inject(CatalogoJuego);
  private readonly musica = inject(CATALOGO_MUSICAL);
  private readonly modo = inject(MODO_JUEGO);
  private readonly player = inject(ClipPlayerService);

  readonly estado = signal<EstadoPartida>('inicio');
  readonly mensajeError = signal('');
  readonly ronda = signal(0);
  readonly paso = signal(0);
  readonly objetivo = signal<Tema | null>(null);
  readonly intentos = signal<Intento[]>([]);
  readonly resultados = signal<Resultado[]>([]);
  readonly ficha = signal<Ficha | null>(null);

  readonly puntaje = computed(() => puntajeTotal(this.resultados()));
  readonly ultimoResultado = computed(() => this.resultados().at(-1) ?? null);
  readonly segundosActuales = computed(() => PASOS[this.paso()]);
  readonly siguienteSalto = computed(() => segundosDeSalto(this.paso()));
  readonly esUltimaRonda = computed(() => this.ronda() >= RONDAS);
  /** Claves de los temas ya probados en esta ronda (se ocultan del buscador). */
  readonly clavesProbadas = computed(
    () => new Set(this.intentos().flatMap((i) => (i.clave ? [i.clave] : []))),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.player.detener());
  }

  async empezar(): Promise<void> {
    this.resultados.set([]);
    this.ronda.set(0);
    this.modo.nuevaPartida();
    if (!this.catalogo.cargado()) {
      this.estado.set('cargando');
      try {
        await this.catalogo.cargar();
      } catch (e) {
        this.mostrarError(e);
        return;
      }
    }
    await this.nuevaRonda();
  }

  async nuevaRonda(): Promise<void> {
    this.player.detener();
    this.estado.set('cargando');
    this.paso.set(0);
    this.intentos.set([]);
    this.ficha.set(null);
    try {
      const tema = await this.modo.siguienteTema();
      // El detalle trae un link de audio recién firmado (los del catálogo pueden estar vencidos).
      const detalle = await this.musica.detalleTema(tema.id).catch(() => null);
      await this.player.cargar(detalle?.preview || tema.preview);
      this.ficha.set(armarFicha(tema, this.catalogo.artistas(), detalle?.fechaLanzamiento));
      this.objetivo.set(tema);
      this.ronda.update((r) => r + 1);
      this.estado.set('jugando');
    } catch (e) {
      this.mostrarError(e);
    }
  }

  /** Desde la pantalla de error: si falló la carga inicial, arranca de nuevo; si no, otra ronda. */
  reintentar(): void {
    void (this.catalogo.cargado() ? this.nuevaRonda() : this.empezar());
  }

  /** Play/pausa del fragmento actual. */
  async escuchar(): Promise<void> {
    if (this.player.sonando()) {
      this.player.detener(false);
      return;
    }
    await this.player.reproducir(this.segundosActuales());
  }

  escucharCompleto(): void {
    if (this.player.sonando()) this.player.detener(false);
    else void this.player.reproducir(PREVIEW_COMPLETO);
  }

  saltar(): void {
    this.registrar({ tipo: 'salto', texto: 'Saltado' });
  }

  adivinar(tema: Tema): void {
    const objetivo = this.objetivo();
    if (!objetivo) return;
    const tipo = evaluarIntento(tema, objetivo);
    const intento: Intento = {
      tipo,
      texto: `${tema.titulo} — ${tema.artista.nombre}`,
      clave: claveTema(tema),
    };
    if (tipo === 'acierto') {
      this.player.detener(false);
      this.intentos.update((l) => [...l, intento]);
      this.terminarRonda(true);
    } else {
      this.registrar(intento);
    }
  }

  siguiente(): void {
    if (this.esUltimaRonda()) {
      this.player.detener();
      this.estado.set('fin');
    } else {
      void this.nuevaRonda();
    }
  }

  private registrar(intento: Intento): void {
    this.intentos.update((l) => [...l, intento]);
    if (this.paso() >= ULTIMO_PASO) {
      this.player.detener(false);
      this.terminarRonda(false);
    } else {
      this.paso.update((p) => p + 1);
      // Si estaba sonando, sigue sonando hasta el nuevo límite (sin volver a empezar).
      this.player.extender(this.segundosActuales());
    }
  }

  private terminarRonda(acerto: boolean): void {
    const tema = this.objetivo()!;
    this.resultados.update((r) => [...r, resultadoDeRonda(tema, acerto ? this.paso() : null)]);
    this.estado.set('revelado');
  }

  private mostrarError(e: unknown): void {
    console.error(e);
    this.mensajeError.set(
      e instanceof Error ? e.message : 'No se pudo conectar con Deezer. ¿Está corriendo ng serve?',
    );
    this.estado.set('error');
  }
}
