import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { temaDePrueba } from '../../testing/temas-de-prueba';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { CATALOGO_MUSICAL, CatalogoMusical, Tema } from '../core/catalogo/catalogo-musical';
import { CATALOGO_PUBLICADO } from '../core/catalogo/catalogo-publicado';
import { VIDEOS_TEMA, VideoTema, VideosDeTemas } from '../core/catalogo/videos-tema';
import { hoyAR } from '../core/util/fechas';
import { ESTADISTICAS, EstadisticasRepo } from './estadisticas/estadisticas';
import { MODO_JUEGO, ModoJuego } from './modos/modo-juego';
import { CatalogoJuego } from './catalogo-juego';
import { DETALLE_VIGENTE_MS, PartidaStore } from './partida.store';
import { PROGRESO_DIARIO, ProgresoDelDia, ProgresoRepo } from './progreso-diario';
import { PASOS, RONDAS, resultadoDeRonda } from './reglas';

const temas = Array.from({ length: RONDAS }, (_, i) =>
  temaDePrueba(i + 1, `Tema ${i + 1}`, 'Soda Stereo'),
);

/** Progreso en memoria: cada test arranca sin haber jugado (o con lo que se le pase). */
class ProgresoEnMemoria implements ProgresoRepo {
  constructor(public guardado: ProgresoDelDia | null = null) {}
  leer(fecha: string) {
    return this.guardado?.fecha === fecha ? structuredClone(this.guardado) : null;
  }
  guardar(p: ProgresoDelDia) {
    this.guardado = structuredClone(p);
  }
  reglasOcultas() {
    return false;
  }
  ocultarReglas() {
    /* no hace falta */
  }
}

function crearStore(
  catalogo: Partial<CatalogoMusical> = {},
  buscarVideo: VideosDeTemas['buscar'] = async () => ({
    url: 'https://www.youtube.com/watch?v=abc',
    reproducciones: 12_345_678,
  }),
  progreso = new ProgresoEnMemoria(),
  estadisticas: EstadisticasRepo = {
    guardarPartida: vi.fn(async () => {}),
    delDia: async () => ({ jugadores: 0, puntos: [], temas: [] }),
  },
  conModo: Partial<ModoJuego> = {},
) {
  const modo: ModoJuego = {
    prepararPartida: vi.fn(async () => {}),
    temaDeRonda: async (i) => ({ tema: temas[i] }),
    ...conModo,
  };
  const musica: CatalogoMusical = {
    cargarCatalogo: async () => ({
      artistas: [{ id: 1, nombre: 'Soda Stereo', fans: 1_776_756 }],
      temas,
    }),
    detalleTema: async () => ({
      preview: 'https://audio/fresco.mp3',
      fechaLanzamiento: '1985-11-01',
    }),
    ...catalogo,
  };
  const player = {
    sonando: signal(false),
    posicion: signal(0),
    cargar: vi.fn(async () => {}),
    reproducir: vi.fn(async () => {}),
    extender: vi.fn(() => false),
    detener: vi.fn(),
    precargar: vi.fn(),
    olvidarPrecarga: vi.fn(),
  };
  TestBed.configureTestingModule({
    providers: [
      PartidaStore,
      { provide: MODO_JUEGO, useValue: modo },
      { provide: CATALOGO_MUSICAL, useValue: musica },
      { provide: CATALOGO_PUBLICADO, useValue: { leer: async () => null } },
      { provide: ClipPlayerService, useValue: player },
      { provide: VIDEOS_TEMA, useValue: { buscar: buscarVideo } satisfies VideosDeTemas },
      { provide: PROGRESO_DIARIO, useValue: progreso },
      { provide: ESTADISTICAS, useValue: estadisticas },
    ],
  });
  return { store: TestBed.inject(PartidaStore), player, modo, progreso, estadisticas };
}

const elegido = (t: Tema) => t;
const vaciarPendientes = () => new Promise((r) => setTimeout(r));

describe('PartidaStore', () => {
  it('arranca la primera ronda con el audio fresco y la ficha', async () => {
    const { store, player } = crearStore();
    await store.empezar();
    expect(store.estado()).toBe('jugando');
    expect(store.ronda()).toBe(1);
    expect(player.cargar).toHaveBeenCalledWith('https://audio/fresco.mp3');
    expect(store.ficha()?.anio).toBe('1985');
    expect(store.ficha()?.fans).toBe('1,8 M');
  });

  it('busca el video de YouTube sin frenar la ronda', async () => {
    let responder!: (v: VideoTema | null) => void;
    const { store } = crearStore({}, () => new Promise((r) => (responder = r)));
    await store.empezar();
    expect(store.estado()).toBe('jugando');
    expect(store.video()).toBeUndefined();
    responder({ url: 'https://www.youtube.com/watch?v=abc', reproducciones: 42 });
    await vaciarPendientes();
    expect(store.video()?.reproducciones).toBe(42);
  });

  it('si YouTube falla, sigue jugando sin video', async () => {
    const { store } = crearStore({}, async () => {
      throw new Error('sin clave');
    });
    await store.empezar();
    await vaciarPendientes();
    expect(store.estado()).toBe('jugando');
    expect(store.video()).toBeNull();
  });

  it('no pisa el video del tema nuevo con uno que llega tarde', async () => {
    const pendientes: ((v: VideoTema | null) => void)[] = [];
    const { store } = crearStore({}, () => new Promise((r) => pendientes.push(r)));
    await store.empezar();
    store.adivinar(temas[0]);
    await store.nuevaRonda();
    pendientes[0]({ url: 'viejo', reproducciones: 1 });
    await vaciarPendientes();
    expect(store.video()).toBeUndefined();
    pendientes[1]({ url: 'nuevo', reproducciones: 2 });
    await vaciarPendientes();
    expect(store.video()?.url).toBe('nuevo');
  });

  it('saltar alarga el fragmento y extiende el audio si está sonando', async () => {
    const { store, player } = crearStore();
    await store.empezar();
    store.saltar();
    expect(store.paso()).toBe(1);
    expect(store.segundosActuales()).toBe(1);
    expect(player.extender).toHaveBeenCalledWith(1);
  });

  it('acertar en el segundo intento da 80 puntos', async () => {
    const { store } = crearStore();
    await store.empezar();
    store.adivinar(temaDePrueba(99, 'Otro', 'Otra Banda', 2));
    store.adivinar(elegido(temas[0]));
    expect(store.estado()).toBe('revelado');
    expect(store.ultimoResultado()?.puntos).toBe(80);
    expect(store.intentos().map((i) => i.tipo)).toEqual(['error', 'acierto']);
  });

  it('oculta del buscador los temas ya probados', async () => {
    const { store } = crearStore();
    await store.empezar();
    store.adivinar(temas[1]);
    expect(store.intentos()[0].tipo).toBe('artista');
    expect(store.clavesProbadas().size).toBe(1);
  });

  it('después de 5 intentos fallidos la ronda se pierde', async () => {
    const { store } = crearStore();
    await store.empezar();
    for (let i = 0; i < 5; i++) store.saltar();
    expect(store.estado()).toBe('revelado');
    expect(store.ultimoResultado()?.paso).toBeNull();
  });

  it(`termina después de ${RONDAS} temas`, async () => {
    const { store } = crearStore();
    await store.empezar();
    for (let r = 0; r < RONDAS; r++) {
      store.adivinar(temas[r]);
      store.siguiente();
      await vaciarPendientes();
      await vi.waitFor(() => expect(store.estado()).not.toBe('cargando'));
    }
    expect(store.estado()).toBe('fin');
    expect(store.puntaje()).toBe(RONDAS * 100);
  });

  it('si no se pueden preparar los temas muestra el error', async () => {
    const falla = async () => {
      throw new Error('Deezer caído');
    };
    const { store } = crearStore({}, undefined, undefined, undefined, { prepararPartida: falla });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await store.empezar();
    expect(store.estado()).toBe('error');
    expect(store.mensajeError()).toBe('Deezer caído');
  });

  it('no espera el catálogo: la ficha completa fans y dificultad cuando llega', async () => {
    let entregar!: () => void;
    const llega = new Promise<void>((r) => (entregar = r));
    const { store } = crearStore({
      cargarCatalogo: async () => {
        await llega;
        return { artistas: [{ id: 1, nombre: 'Soda Stereo', fans: 1_776_756 }], temas };
      },
    });
    await store.empezar();
    expect(store.estado()).toBe('jugando');
    expect(store.ficha()?.anio).toBe('1985');
    expect(store.ficha()?.fans).toBeNull();
    entregar();
    await TestBed.inject(CatalogoJuego).cargar();
    expect(store.ficha()?.fans).toBe('1,8 M');
    expect(store.ficha()?.nivel).not.toBeNull();
  });

  it('si falla el catálogo igual se juega (el buscador ofrece reintentar)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { store } = crearStore({
      cargarCatalogo: async () => {
        throw new Error('Deezer caído');
      },
    });
    await store.empezar();
    expect(store.estado()).toBe('jugando');
    expect(TestBed.inject(CatalogoJuego).fallo()).toBe(true);
  });

  it('usa el audio que ya pidió el modo si todavía no venció', async () => {
    const detalleTema = vi.fn(async () => ({ preview: 'https://audio/otro.mp3' }));
    const { store, modo, player } = crearStore({ detalleTema });
    modo.temaDeRonda = async (i) => ({
      tema: temas[i],
      detalle: { preview: 'https://audio/del-modo.mp3' },
      detalleEn: Date.now(),
    });
    await store.empezar();
    expect(player.cargar).toHaveBeenCalledWith('https://audio/del-modo.mp3');
    expect(detalleTema).not.toHaveBeenCalled();
  });

  it('mientras se juega un tema, precarga el audio del que sigue', async () => {
    const detalleTema = vi.fn(async (id: number) => ({ preview: `https://audio/${id}-fresco.mp3` }));
    const { store, player } = crearStore({ detalleTema });
    await store.empezar();
    await vaciarPendientes();
    expect(player.precargar).toHaveBeenCalledWith('https://audio/2-fresco.mp3');

    // Al pasar al segundo, usa lo precargado: no vuelve a pedir el detalle.
    store.saltar();
    for (let p = 1; p < PASOS.length; p++) store.saltar();
    expect(store.estado()).toBe('revelado');
    store.siguiente();
    await vaciarPendientes();
    expect(player.cargar).toHaveBeenLastCalledWith('https://audio/2-fresco.mp3');
    expect(detalleTema.mock.calls.filter(([id]) => id === 2)).toHaveLength(1);
  });

  it('en el último tema no precarga nada', async () => {
    const progreso = new ProgresoEnMemoria({
      fecha: hoyAR(),
      resultados: temas.slice(0, RONDAS - 1).map((t) => resultadoDeRonda(t, null, [])),
    });
    const { store, player } = crearStore({}, undefined, progreso);
    await store.empezar();
    await vaciarPendientes();
    expect(store.ronda()).toBe(RONDAS);
    expect(player.precargar).not.toHaveBeenCalled();
  });

  it('si el audio que pidió el modo es viejo, lo vuelve a pedir', async () => {
    const detalleTema = vi.fn(async () => ({ preview: 'https://audio/nuevo.mp3' }));
    const { store, modo, player } = crearStore({ detalleTema });
    modo.temaDeRonda = async (i) => ({
      tema: temas[i],
      detalle: { preview: 'https://audio/vencido.mp3' },
      detalleEn: Date.now() - DETALLE_VIGENTE_MS - 1,
    });
    await store.empezar();
    expect(player.cargar).toHaveBeenCalledWith('https://audio/nuevo.mp3');
  });

  it('prepara la partida de hoy (los mismos temas para todos)', async () => {
    const { store, modo } = crearStore();
    await store.empezar();
    expect(modo.prepararPartida).toHaveBeenCalledWith(hoyAR());
    expect(store.fecha()).toBe(hoyAR());
  });

  it('usa el año que cargó el admin en vez del de Deezer', async () => {
    const { store, modo } = crearStore();
    modo.temaDeRonda = async (i) => ({ tema: temas[i], anio: 1969 });
    await store.empezar();
    expect(store.ficha()?.anio).toBe('1969');
  });

  it('una vez terminada, no se puede volver a jugar ese día', async () => {
    const { store, progreso, modo } = crearStore();
    await store.empezar();
    for (let r = 0; r < RONDAS; r++) {
      store.adivinar(temas[r]);
      store.siguiente();
      await vaciarPendientes();
      await vi.waitFor(() => expect(store.estado()).not.toBe('cargando'));
    }
    expect(store.estado()).toBe('fin');

    // Recarga la página: vuelve directo al resultado y "empezar" no arranca otra partida.
    TestBed.resetTestingModule();
    const otra = crearStore({}, undefined, progreso);
    expect(otra.store.estado()).toBe('fin');
    expect(otra.store.puntaje()).toBe(RONDAS * 100);
    await otra.store.empezar();
    expect(otra.store.estado()).toBe('fin');
    expect(otra.modo.prepararPartida).not.toHaveBeenCalled();
    expect(modo.prepararPartida).toHaveBeenCalledTimes(1);
  });

  it('si recarga en medio de un tema, sigue con los intentos que ya usó', async () => {
    const { store, progreso } = crearStore();
    await store.empezar();
    store.adivinar(temas[0]); // acierta el primero
    store.siguiente();
    await vi.waitFor(() => expect(store.estado()).toBe('jugando'));
    store.saltar();
    store.saltar();

    TestBed.resetTestingModule();
    const otra = crearStore({}, undefined, progreso);
    expect(otra.store.estado()).toBe('inicio');
    expect(otra.store.empezada()).toBe(true);
    await otra.store.empezar();
    expect(otra.store.ronda()).toBe(2);
    expect(otra.store.paso()).toBe(2);
    expect(otra.store.intentos().map((i) => i.tipo)).toEqual(['salto', 'salto']);
    expect(otra.store.objetivo()).toBe(temas[1]);
  });

  it('al terminar guarda la partida en la base una sola vez', async () => {
    const { store, progreso, estadisticas } = crearStore();
    await store.empezar();
    for (let r = 0; r < RONDAS; r++) {
      if (r === 1) store.saltar();
      store.adivinar(temas[r]);
      store.siguiente();
      await vaciarPendientes();
      await vi.waitFor(() => expect(store.estado()).not.toBe('cargando'));
    }
    await store.esperarEnvio();
    expect(estadisticas.guardarPartida).toHaveBeenCalledExactlyOnceWith(hoyAR(), [0, 1, 0]);
    expect(progreso.guardado?.enviada).toBe(true);

    // Al recargar no lo vuelve a mandar.
    TestBed.resetTestingModule();
    crearStore({}, undefined, progreso, estadisticas);
    await store.esperarEnvio();
    expect(estadisticas.guardarPartida).toHaveBeenCalledTimes(1);
  });

  it('si no se pudo guardar en la base, lo reintenta al volver', async () => {
    const terminada = new ProgresoEnMemoria({
      fecha: hoyAR(),
      resultados: temas.map((tema) => ({ tema, paso: null, puntos: 0 })),
    });
    const guardarPartida = vi.fn(async () => {});
    const { store } = crearStore({}, undefined, terminada, {
      guardarPartida,
      delDia: async () => ({ jugadores: 0, puntos: [], temas: [] }),
    });
    await store.esperarEnvio();
    expect(guardarPartida).toHaveBeenCalledWith(hoyAR(), [null, null, null]);
    expect(terminada.guardado?.enviada).toBe(true);
  });

  it('el progreso de otro día no cuenta', () => {
    const viejo = new ProgresoEnMemoria({
      fecha: '2000-01-01',
      resultados: temas.map((tema) => ({ tema, paso: 0, puntos: 100 })),
    });
    const { store } = crearStore({}, undefined, viejo);
    expect(store.estado()).toBe('inicio');
    expect(store.empezada()).toBe(false);
  });
});
