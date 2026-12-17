import { Injectable, computed, inject, signal } from '@angular/core';
import { hoyAR } from '../core/util/fechas';
import { DICCIONARIO } from './diccionario/diccionario';
import { PALABRA_DEL_DIA } from './palabra-del-dia';
import { PROGRESO_PALABRITA } from './progreso-palabrita';
import {
  EstadoPartida,
  INTENTOS,
  IntentoEvaluado,
  estadoPartida,
  estadoTeclado,
  evaluarIntento,
  letraDeTecla,
  problemaDelIntento,
} from './reglas';

/** Cuánto tarda en darse vuelta cada ficha al mandar un intento (la animación del CSS). */
export const MS_POR_FICHA = 300;

export type EstadoPantalla = 'cargando' | 'sin-palabra' | 'error' | EstadoPartida;

const AVISOS = {
  'faltan-letras': 'Faltan letras',
  repetido: 'Ya probaste esa palabra',
  'no-existe': 'No conozco esa palabra',
} as const;

/** Estado y flujo de una partida de Palabrita (se provee en la página). */
@Injectable()
export class PalabritaStore {
  private readonly repo = inject(PALABRA_DEL_DIA);
  private readonly diccionario = inject(DICCIONARIO);
  private readonly progreso = inject(PROGRESO_PALABRITA);

  readonly fecha = signal(hoyAR());
  private readonly palabra = signal<string | null>(null);
  private readonly cargada = signal<'cargando' | 'ok' | 'sin-palabra' | 'error'>('cargando');

  /** Las palabras ya probadas. */
  readonly intentos = signal<string[]>([]);
  /** Lo que está escribiendo (todavía sin mandar). */
  readonly actual = signal('');
  /** Aviso corto arriba del tablero ("No conozco esa palabra"…). */
  readonly aviso = signal<string | null>(null);
  /** Cambia cada vez que hay que sacudir la fila (intento rechazado). */
  readonly sacudidas = signal(0);
  /** Fila que se está dando vuelta (después de mandar), o null. */
  readonly revelando = signal<number | null>(null);
  /** Mientras se chequea en el diccionario (para no mandar dos veces). */
  private readonly chequeando = signal(false);

  readonly largo = computed(() => this.palabra()?.length ?? 6);
  readonly evaluados = computed<IntentoEvaluado[]>(() => {
    const palabra = this.palabra();
    return palabra ? this.intentos().map((i) => evaluarIntento(i, palabra)) : [];
  });
  /** Colores del teclado: la fila que se está dando vuelta se suma recién al terminar. */
  readonly teclado = computed(() => {
    const revelando = this.revelando();
    const evaluados = this.evaluados();
    return estadoTeclado(revelando === null ? evaluados : evaluados.slice(0, revelando));
  });
  readonly partida = computed<EstadoPartida>(() => {
    const palabra = this.palabra();
    return palabra ? estadoPartida(this.intentos(), palabra) : 'jugando';
  });
  /** Lo que muestra la pantalla. El final se muestra cuando termina de darse vuelta la fila. */
  readonly estado = computed<EstadoPantalla>(() => {
    const cargada = this.cargada();
    if (cargada !== 'ok') return cargada;
    const partida = this.partida();
    return partida !== 'jugando' && this.revelando() !== null ? 'jugando' : partida;
  });
  /** La respuesta: solo se da cuando la partida terminó. */
  readonly respuesta = computed(() => (this.partida() === 'jugando' ? null : this.palabra()));

  readonly INTENTOS = INTENTOS;

  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  /** Trae la palabra de hoy y retoma lo que ya había jugado. */
  async iniciar(): Promise<void> {
    const fecha = hoyAR();
    this.fecha.set(fecha);
    this.cargada.set('cargando');
    try {
      const palabra = await this.repo.delDia(fecha);
      if (!palabra) {
        this.cargada.set('sin-palabra');
        return;
      }
      void this.diccionario.cargar(palabra.length); // se baja mientras lee las reglas
      this.palabra.set(palabra);
      this.intentos.set(this.progreso.leer(fecha)?.intentos ?? []);
      this.cargada.set('ok');
      this.enviarPartida();
    } catch (e) {
      console.warn(e);
      this.cargada.set('error');
    }
  }

  /** Una tecla (física o de la pantalla): letra, "Enter" o "Backspace". */
  tecla(tecla: string): void {
    if (this.estado() !== 'jugando' || this.revelando() !== null) return;
    if (tecla === 'Enter') {
      void this.enviar();
    } else if (tecla === 'Backspace') {
      this.actual.update((a) => a.slice(0, -1));
    } else {
      const letra = letraDeTecla(tecla);
      if (letra && this.actual().length < this.largo()) this.actual.update((a) => a + letra);
    }
  }

  /** Manda lo escrito: si es válido lo suma a los intentos y da vuelta la fila. */
  async enviar(): Promise<void> {
    const palabra = this.palabra();
    if (!palabra || this.chequeando()) return;
    const intento = this.actual();
    const problema = problemaDelIntento(intento, palabra.length, this.intentos());
    if (problema) return this.rechazar(AVISOS[problema]);

    if (intento !== palabra) {
      this.chequeando.set(true);
      const existe = await this.diccionario.existe(intento);
      this.chequeando.set(false);
      if (!existe) return this.rechazar(AVISOS['no-existe']);
    }

    const fila = this.intentos().length;
    this.intentos.update((i) => [...i, intento]);
    this.actual.set('');
    this.progreso.guardar({ fecha: this.fecha(), intentos: this.intentos() });
    this.revelando.set(fila);
    setTimeout(() => {
      this.revelando.set(null);
      this.enviarPartida();
    }, palabra.length * MS_POR_FICHA + MS_POR_FICHA);
  }

  private rechazar(aviso: string): void {
    this.sacudidas.update((n) => n + 1);
    this.aviso.set(aviso);
    clearTimeout(this.temporizadorAviso);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 1800);
  }

  /**
   * Si la partida terminó y todavía no se guardó en la base, la manda (suma la racha).
   * Si falla (sin conexión…), queda pendiente y se reintenta la próxima vez que abra el juego.
   */
  private enviando = false;
  private enviarPartida(): void {
    const fecha = this.fecha();
    const guardado = this.progreso.leer(fecha);
    if (this.partida() === 'jugando' || !guardado || guardado.enviada || this.enviando) return;
    this.enviando = true;
    this.repo
      .guardarPartida(fecha, guardado.intentos)
      .then(() => this.progreso.guardar({ ...guardado, enviada: true }))
      .catch((e) => console.warn('No se pudo guardar la partida en la base', e))
      .finally(() => (this.enviando = false));
  }
}
