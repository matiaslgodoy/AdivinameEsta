import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { CATALOGO_MUSICAL, DetalleTema, Tema } from '../core/catalogo/catalogo-musical';
import { VIDEOS_TEMA, VideoTema } from '../core/catalogo/videos-tema';
import { hoyAR } from '../core/util/fechas';
import { CatalogoJuego } from './catalogo-juego';
import { ESTADISTICAS } from './estadisticas/estadisticas';
import { Ficha, armarFicha } from './ficha/armar-ficha';
import { MODO_JUEGO, TemaDeRonda } from './modos/modo-juego';
import { PROGRESO_DIARIO } from './progreso-diario';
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
/** Los links de audio de Deezer vencen a los ~15 min: uno más viejo que esto se vuelve a pedir. */
export const DETALLE_VIGENTE_MS = 10 * 60 * 1000;

/**
 * Estado y flujo de la partida del día. Se provee en el componente `Juego`.
 * Hay una sola partida por día: el progreso se guarda en cada intento, así recargar
 * la página sigue donde estaba y, al terminar, solo queda ver el resultado.
 */
@Injectable()
export class PartidaStore {
  private readonly catalogo = inject(CatalogoJuego);
  private readonly musica = inject(CATALOGO_MUSICAL);
  private readonly modo = inject(MODO_JUEGO);
  private readonly player = inject(ClipPlayerService);
  private readonly videos = inject(VIDEOS_TEMA);
  private readonly progreso = inject(PROGRESO_DIARIO);
  private readonly estadisticas = inject(ESTADISTICAS);

  /** Día de la partida (`AAAA-MM-DD`, Argentina). */
  readonly fecha = signal(hoyAR());
  readonly estado = signal<EstadoPartida>('inicio');
  readonly mensajeError = signal('');
  readonly ronda = signal(0);
  readonly paso = signal(0);
  readonly objetivo = signal<Tema | null>(null);
  readonly intentos = signal<Intento[]>([]);
  readonly resultados = signal<Resultado[]>([]);
  /** Tema y año de la ficha; los fans y la dificultad aparecen cuando llega el catálogo. */
  private readonly datosFicha = signal<{ tema: Tema; fecha?: string } | null>(null);
  readonly ficha = computed<Ficha | null>(() => {
    const datos = this.datosFicha();
    return datos ? armarFicha(datos.tema, this.catalogo.artistas(), datos.fecha) : null;
  });
  /** Video del tema en YouTube: `undefined` mientras se busca, `null` si no se encontró. */
  readonly video = signal<VideoTema | null | undefined>(undefined);
  private temaEnCurso: Tema | null = null;
  /** Detalle (audio firmado) del tema que sigue, pedido mientras se juega el actual. */
  private precarga: { ronda: number; detalle: DetalleTema; en: number } | null = null;
  /** Envío de la partida terminada a la base (los resultados de la gente la esperan). */
  private envio: Promise<void> = Promise.resolve();
  private enviando: string | null = null;
  /** Preparación de la partida (catálogo + temas del día), una por fecha. */
  private preparacion: { fecha: string; promesa: Promise<void> } | null = null;

  /** Ya empezó la partida de hoy (aunque sea un intento): el botón dice "Seguir jugando". */
  readonly empezada = signal(false);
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
    inject(DestroyRef).onDestroy(() => {
      this.player.detener();
      this.player.olvidarPrecarga();
    });
    this.restaurar();
    // Se adelanta la carga mientras el jugador lee la intro: "Arrancar" casi no espera.
    if (this.estado() !== 'fin') void this.preparar();
  }

  /** Arranca (o retoma) la partida de hoy. Si ya la terminó, muestra el resultado. */
  async empezar(): Promise<void> {
    this.restaurar();
    if (this.estado() === 'fin') return;
    this.estado.set('cargando');
    try {
      await this.preparar();
    } catch (e) {
      this.mostrarError(e);
      return;
    }
    await this.nuevaRonda();
  }

  /** Carga el tema de la ronda que sigue (la cantidad de rondas terminadas). */
  async nuevaRonda(): Promise<void> {
    this.player.detener();
    this.estado.set('cargando');
    this.paso.set(0);
    this.intentos.set([]);
    this.datosFicha.set(null);
    this.video.set(undefined);
    const i = this.resultados().length;
    try {
      const ronda = await this.modo.temaDeRonda(i);
      const { tema, anio } = ronda;
      // YouTube va en paralelo y no frena la ronda: la ficha lo muestra cuando llega.
      void this.buscarVideo(tema);
      // El detalle trae un link de audio recién firmado (los del catálogo pueden estar
      // vencidos). Si ya se pidió hace poco (el modo o la precarga), se usa ese.
      const detalle =
        this.detalleGuardado(i, ronda) ??
        (await this.musica.detalleTema(tema.id).catch(() => null));
      await this.player.cargar(detalle?.preview || tema.preview);
      const fecha = anio ? String(anio) : detalle?.fechaLanzamiento;
      this.datosFicha.set({ tema, fecha });
      this.objetivo.set(tema);
      this.ronda.set(i + 1);
      // Si recargó en medio de este tema, vuelve con los intentos que ya había usado.
      const enCurso = this.progreso.leer(this.fecha())?.enCurso;
      if (enCurso?.ronda === i) {
        this.paso.set(enCurso.paso);
        this.intentos.set(enCurso.intentos);
      }
      this.estado.set('jugando');
      void this.precargarSiguiente(i + 1);
    } catch (e) {
      this.mostrarError(e);
    }
  }

  /** Un detalle ya pedido (por el modo o por la precarga) que todavía no venció. */
  private detalleGuardado(i: number, ronda: TemaDeRonda): DetalleTema | undefined {
    const guardados = [
      this.precarga?.ronda === i ? this.precarga : null,
      ronda.detalle ? { detalle: ronda.detalle, en: ronda.detalleEn ?? 0 } : null,
    ];
    return guardados.find((g) => g && Date.now() - g.en < DETALLE_VIGENTE_MS)?.detalle;
  }

  /**
   * Mientras se juega un tema, va pidiendo el audio del que sigue: así "Siguiente" no
   * espera. Si algo falla no pasa nada: la ronda lo vuelve a pedir al empezar.
   */
  private async precargarSiguiente(i: number): Promise<void> {
    if (i >= RONDAS) return;
    try {
      const ronda = await this.modo.temaDeRonda(i);
      let detalle = this.detalleGuardado(i, ronda);
      if (!detalle) {
        const en = Date.now();
        detalle = await this.musica.detalleTema(ronda.tema.id);
        this.precarga = { ronda: i, detalle, en };
      }
      this.player.precargar(detalle.preview || ronda.tema.preview);
    } catch (e) {
      console.warn('No se pudo precargar el tema que sigue', e);
    }
  }

  /** Desde la pantalla de error: vuelve a intentar desde donde quedó. */
  reintentar(): void {
    void this.empezar();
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
    this.registrar({ tipo: 'salto', texto: 'Pasar' });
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

  /**
   * Prepara los temas de hoy. El catálogo (para el buscador y la ficha) se pide a la vez
   * pero no se espera: la ronda puede arrancar antes, y si falla el buscador ofrece reintentar.
   * Si ya se está preparando para hoy, devuelve esa misma carga; si falla, la próxima vez
   * vuelve a probar.
   */
  private preparar(): Promise<void> {
    const fecha = this.fecha();
    if (this.preparacion?.fecha !== fecha) {
      this.catalogo.cargar().catch((e) => console.warn('No se pudo cargar el catálogo', e));
      const promesa = (async () => this.modo.prepararPartida(fecha))();
      promesa.catch(() => {
        if (this.preparacion?.promesa === promesa) this.preparacion = null;
      });
      this.preparacion = { fecha, promesa };
    }
    return this.preparacion.promesa;
  }

  private async buscarVideo(tema: Tema): Promise<void> {
    this.temaEnCurso = tema;
    const video = await this.videos.buscar(tema).catch(() => null);
    // Si mientras buscaba ya se pasó a otro tema, no pisa el video del nuevo.
    if (this.temaEnCurso === tema) this.video.set(video);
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
      this.guardarProgreso();
    }
  }

  private terminarRonda(acerto: boolean): void {
    const tema = this.objetivo()!;
    this.resultados.update((r) => [...r, resultadoDeRonda(tema, acerto ? this.paso() : null, this.intentos())]);
    this.guardarProgreso(false);
    this.enviarPartida();
    this.estado.set('revelado');
  }

  /** Espera a que la partida terminada llegue a la base (si falla, no corta nada). */
  esperarEnvio(): Promise<void> {
    return this.envio;
  }

  /**
   * Si la partida de hoy está terminada y todavía no se guardó en la base, la manda.
   * Si falla (sin conexión, etc.), queda marcada como pendiente y se reintenta al volver.
   */
  private enviarPartida(): void {
    const fecha = this.fecha();
    const guardado = this.progreso.leer(fecha);
    if (!guardado || guardado.enviada || guardado.resultados.length < RONDAS) return;
    if (this.enviando === fecha) return;
    this.enviando = fecha;
    const intentos = guardado.resultados.map((r) => r.paso);
    this.envio = this.estadisticas
      .guardarPartida(fecha, intentos)
      .then(() => {
        const actual = this.progreso.leer(fecha);
        if (actual) this.progreso.guardar({ ...actual, enviada: true });
      })
      .catch((e) => {
        this.enviando = null;
        console.warn('No se pudo guardar la partida en la base', e);
      });
  }

  /** Lee cómo va la partida de hoy. Si ya está terminada, va directo al resultado. */
  private restaurar(): void {
    this.fecha.set(hoyAR());
    const guardado = this.progreso.leer(this.fecha());
    this.resultados.set(guardado?.resultados ?? []);
    this.empezada.set(!!guardado);
    this.ronda.set(this.resultados().length);
    if (this.resultados().length >= RONDAS) {
      this.estado.set('fin');
      this.enviarPartida();
    }
  }

  private guardarProgreso(conRondaEnCurso = true): void {
    this.progreso.guardar({
      fecha: this.fecha(),
      resultados: this.resultados(),
      enCurso: conRondaEnCurso
        ? { ronda: this.resultados().length, paso: this.paso(), intentos: this.intentos() }
        : undefined,
    });
  }

  private mostrarError(e: unknown): void {
    console.error(e);
    this.mensajeError.set(
      e instanceof Error ? e.message : 'No se pudo conectar con Deezer. ¿Está corriendo ng serve?',
    );
    this.estado.set('error');
  }
}
