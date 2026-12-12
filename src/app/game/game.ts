import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ARTISTAS } from '../core/artistas';
import { ClipPlayerService } from '../core/clip-player.service';
import { DeezerArtist, DeezerService, DeezerTrack } from '../core/deezer.service';
import { Nivel, calcularDificultad, numeroRedondo } from '../core/dificultad';
import { normalizar, normalizarTitulo } from '../core/normalize';

/** Duración (en segundos) del fragmento en cada intento. */
export const PASOS = [1, 2, 3, 5, 10, 20] as const;
/** Puntos según en qué intento acertás. */
export const PUNTOS = [100, 80, 60, 40, 20, 10] as const;
export const RONDAS = 5;

type Estado = 'inicio' | 'cargando' | 'jugando' | 'revelado' | 'fin' | 'error';
type TipoIntento = 'salto' | 'error' | 'artista' | 'acierto';

interface Intento {
  tipo: TipoIntento;
  texto: string;
  /** artista|título normalizados, para sacarlo de las sugerencias. */
  clave?: string;
}

/** Resultados que se piden por tanda y tope total de la lista de sugerencias. */
const TANDA_SUGERENCIAS = 10;
const MAX_SUGERENCIAS = 30;

interface Ficha {
  anio: string;
  fans: string;
  nivel: Nivel;
}

interface Resultado {
  tema: DeezerTrack;
  paso: number | null; // null = no lo adivinó
  puntos: number;
}

@Component({
  selector: 'app-game',
  templateUrl: './game.html',
  styleUrl: './game.css',
})
export class Game {
  private readonly deezer = inject(DeezerService);
  protected readonly player = inject(ClipPlayerService);

  protected readonly PASOS = PASOS;
  protected readonly RONDAS = RONDAS;
  protected readonly duracionTotal = PASOS[PASOS.length - 1];

  protected readonly estado = signal<Estado>('inicio');
  protected readonly mensajeError = signal('');
  protected readonly ronda = signal(0);
  protected readonly paso = signal(0);
  protected readonly objetivo = signal<DeezerTrack | null>(null);
  protected readonly intentos = signal<Intento[]>([]);
  protected readonly resultados = signal<Resultado[]>([]);
  protected readonly copiado = signal(false);
  protected readonly ficha = signal<Ficha | null>(null);
  private artistas = new Map<string, DeezerArtist>();

  protected readonly puntaje = computed(() =>
    this.resultados().reduce((total, r) => total + r.puntos, 0),
  );
  protected readonly ultimoResultado = computed(() => this.resultados().at(-1) ?? null);
  protected readonly segundosActuales = computed(() => PASOS[this.paso()]);
  protected readonly siguienteSalto = computed(() => {
    const p = this.paso();
    return p < PASOS.length - 1 ? +(PASOS[p + 1] - PASOS[p]).toFixed(1) : 0;
  });

  // --- Autocompletado ---
  protected readonly consulta = signal('');
  protected readonly resaltado = signal(0);
  private readonly temasUsados = new Set<number>();
  private readonly titulosUsados = new Set<string>();

  private readonly lista = viewChild<ElementRef<HTMLUListElement>>('listaSugerencias');

  /**
   * Catálogo del buscador: temas populares de las bandas de ARTISTAS, sin versiones repetidas.
   * Se arma una sola vez al arrancar la primera partida, así el buscador solo sugiere
   * bandas de la lista y responde al instante.
   */
  private readonly catalogo = signal<{ tema: DeezerTrack; texto: string; titulo: string; clave: string }[]>([]);
  /** Cuántas sugerencias se ven (crece de a 10 con el scroll, hasta 30). */
  private readonly visibles = signal(TANDA_SUGERENCIAS);

  /** Claves de los temas ya probados en esta ronda. */
  private readonly clavesProbadas = computed(
    () => new Set(this.intentos().map((i) => i.clave).filter((c): c is string => !!c)),
  );

  /** Todas las coincidencias de la búsqueda, ordenadas y sin temas ya probados. */
  private readonly coincidencias = computed(() => {
    const q = normalizar(this.consulta());
    if (q.length < 2) return [];
    const palabras = q.split(' ');
    const probadas = this.clavesProbadas();
    return this.catalogo()
      .filter((c) => !probadas.has(c.clave) && palabras.every((p) => c.texto.includes(p)))
      .map((c) => ({
        c,
        orden: c.titulo.startsWith(q) ? 0 : c.titulo.includes(q) ? 1 : 2,
      }))
      .sort((x, y) => x.orden - y.orden || y.c.tema.rank - x.c.tema.rank)
      .slice(0, MAX_SUGERENCIAS)
      .map((x) => x.c.tema);
  });

  protected readonly sugerencias = computed(() => this.coincidencias().slice(0, this.visibles()));

  private armarCatalogo(temas: DeezerTrack[]): void {
    const porClave = new Map<string, DeezerTrack>();
    for (const t of temas) {
      const clave = this.claveTema(t);
      const previo = porClave.get(clave);
      if (!previo || t.rank > previo.rank) porClave.set(clave, t);
    }
    this.catalogo.set(
      [...porClave.entries()].map(([clave, tema]) => ({
        tema,
        clave,
        titulo: normalizarTitulo(tema.title),
        texto: `${normalizarTitulo(tema.title)} ${normalizar(tema.artist.name)}`,
      })),
    );
  }

  /** Muestra 10 más cuando el scroll llega abajo. */
  cargarMas(): void {
    if (this.visibles() < this.coincidencias().length) {
      this.visibles.update((v) => Math.min(v + TANDA_SUGERENCIAS, MAX_SUGERENCIAS));
    }
  }

  onScrollLista(ev: Event): void {
    const el = ev.target as HTMLElement;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) this.cargarMas();
  }

  // --- Flujo de la partida ---

  async empezar(): Promise<void> {
    this.resultados.set([]);
    this.ronda.set(0);
    this.temasUsados.clear();
    this.titulosUsados.clear();
    if (!this.artistas.size) {
      this.estado.set('cargando');
      try {
        const { artistas, temas } = await this.deezer.cargarCatalogo(ARTISTAS);
        this.artistas = artistas;
        this.armarCatalogo(temas);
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
    this.consulta.set('');
    this.ficha.set(null);
    try {
      const tema = await this.elegirTema();
      // El detalle trae un link de audio recién firmado (los del catálogo pueden estar vencidos).
      const detalle = await this.deezer.detalleTema(tema.id).catch(() => null);
      await this.player.cargar(detalle?.preview || tema.preview);
      this.ficha.set(this.armarFicha(tema, detalle?.release_date));
      this.objetivo.set(tema);
      this.ronda.update((r) => r + 1);
      this.estado.set('jugando');
    } catch (e) {
      this.mostrarError(e);
    }
  }

  private mostrarError(e: unknown): void {
    console.error(e);
    this.mensajeError.set(
      e instanceof Error ? e.message : 'No se pudo conectar con Deezer. ¿Está corriendo ng serve?',
    );
    this.estado.set('error');
  }

  /** Desde la pantalla de error: si falló la carga inicial, arranca de nuevo; si no, otra ronda. */
  reintentar(): void {
    void (this.artistas.size ? this.nuevaRonda() : this.empezar());
  }

  private async elegirTema(): Promise<DeezerTrack> {
    for (let i = 0; i < 10; i++) {
      const nombre = ARTISTAS[Math.floor(Math.random() * ARTISTAS.length)];
      const artista = await this.deezer.buscarArtista(nombre);
      if (!artista) continue;
      const candidatos = (await this.deezer.temasPopulares(artista.id))
        .slice(0, 25) // los más conocidos, si no es imposible
        .filter(
          (t) => !this.temasUsados.has(t.id) && !this.titulosUsados.has(this.claveTema(t)),
        );
      if (!candidatos.length) continue;
      const tema = candidatos[Math.floor(Math.random() * candidatos.length)];
      this.temasUsados.add(tema.id);
      this.titulosUsados.add(this.claveTema(tema));
      return tema;
    }
    throw new Error('No encontré temas con preview en Deezer. Probá de nuevo en un rato.');
  }

  private armarFicha(tema: DeezerTrack, fecha?: string): Ficha {
    const fansLista = [...this.artistas.values()].map((a) => a.nb_fan ?? 0);
    const artista = [...this.artistas.values()].find((a) => a.id === tema.artist.id);
    const fans = artista?.nb_fan ?? 0;
    return {
      anio: fecha && !fecha.startsWith('0000') ? fecha.slice(0, 4) : '—',
      fans: fans ? numeroRedondo(fans) : '—',
      nivel: calcularDificultad(fans, fansLista),
    };
  }

  private claveTema(t: DeezerTrack): string {
    return `${normalizar(t.artist.name)}|${normalizarTitulo(t.title)}`;
  }

  async escuchar(): Promise<void> {
    if (this.player.sonando()) {
      this.player.detener(false);
      return;
    }
    await this.player.reproducir(this.segundosActuales());
  }

  saltar(): void {
    this.registrar({ tipo: 'salto', texto: 'Saltado' });
  }

  adivinar(tema: DeezerTrack): void {
    const objetivo = this.objetivo();
    if (!objetivo) return;
    const mismoArtista =
      tema.artist.id === objetivo.artist.id ||
      normalizar(tema.artist.name) === normalizar(objetivo.artist.name);
    const mismoTitulo = normalizarTitulo(tema.title) === normalizarTitulo(objetivo.title);
    const texto = `${tema.title} — ${tema.artist.name}`;
    const clave = this.claveTema(tema);

    if (tema.id === objetivo.id || (mismoArtista && mismoTitulo)) {
      this.player.detener(false);
      this.intentos.update((l) => [...l, { tipo: 'acierto', texto, clave }]);
      this.terminarRonda(true);
    } else {
      this.registrar({ tipo: mismoArtista ? 'artista' : 'error', texto, clave });
    }
    this.consulta.set('');
  }

  private registrar(intento: Intento): void {
    this.intentos.update((l) => [...l, intento]);
    if (this.paso() >= PASOS.length - 1) {
      this.player.detener(false);
      this.terminarRonda(false);
    } else {
      this.paso.update((p) => p + 1);
      // Si estaba sonando, sigue sonando hasta el nuevo límite (sin volver a empezar).
      this.player.extender(PASOS[this.paso()]);
    }
  }

  private terminarRonda(acerto: boolean): void {
    const tema = this.objetivo()!;
    const paso = acerto ? this.paso() : null;
    this.resultados.update((r) => [
      ...r,
      { tema, paso, puntos: paso === null ? 0 : PUNTOS[paso] },
    ]);
    this.estado.set('revelado');
  }

  escucharCompleto(): void {
    if (this.player.sonando()) this.player.detener(false);
    else void this.player.reproducir(30);
  }

  siguiente(): void {
    if (this.ronda() >= RONDAS) {
      this.player.detener();
      this.estado.set('fin');
    } else {
      void this.nuevaRonda();
    }
  }

  // --- Input con sugerencias ---

  onInput(valor: string): void {
    this.consulta.set(valor);
    this.resaltado.set(0);
    this.visibles.set(TANDA_SUGERENCIAS);
    this.lista()?.nativeElement.scrollTo({ top: 0 });
  }

  onTecla(ev: KeyboardEvent): void {
    const lista = this.sugerencias();
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      this.resaltado.update((i) => Math.min(i + 1, lista.length - 1));
      this.mostrarResaltado();
      if (this.resaltado() >= lista.length - 2) this.cargarMas();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      this.resaltado.update((i) => Math.max(i - 1, 0));
      this.mostrarResaltado();
    } else if (ev.key === 'Enter' && lista.length) {
      ev.preventDefault();
      this.adivinar(lista[this.resaltado()] ?? lista[0]);
    } else if (ev.key === 'Escape') {
      this.consulta.set('');
    }
  }

  private mostrarResaltado(): void {
    requestAnimationFrame(() =>
      this.lista()?.nativeElement.querySelector('.resaltado')?.scrollIntoView({ block: 'nearest' }),
    );
  }

  // --- Resultado final ---

  protected cuadros(r: Resultado): string {
    return PASOS.map((_, i) =>
      r.paso === null ? '🟥' : i < r.paso ? '⬛' : i === r.paso ? '🟩' : '⬜',
    ).join('');
  }

  async compartir(): Promise<void> {
    const lineas = this.resultados().map((r) => this.cuadros(r));
    const texto = `🎸 AdivinameEsta — rock nacional\n${this.puntaje()}/${RONDAS * PUNTOS[0]}\n${lineas.join('\n')}`;
    try {
      await navigator.clipboard.writeText(texto);
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      /* el portapapeles puede no estar disponible */
    }
  }

  protected formatoSeg(s: number): string {
    return s < 1 ? `${s.toString().replace('.', ',')} s` : `${s} s`;
  }
}
