import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { temaDePrueba } from '../../testing/temas-de-prueba';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { CATALOGO_MUSICAL, CatalogoMusical, Tema } from '../core/catalogo/catalogo-musical';
import { VIDEOS_TEMA, VideoTema, VideosDeTemas } from '../core/catalogo/videos-tema';
import { MODO_JUEGO, ModoJuego } from './modos/modo-juego';
import { PartidaStore } from './partida.store';
import { RONDAS } from './reglas';

const temas = Array.from({ length: RONDAS }, (_, i) =>
  temaDePrueba(i + 1, `Tema ${i + 1}`, 'Soda Stereo'),
);

function crearStore(
  catalogo: Partial<CatalogoMusical> = {},
  buscarVideo: VideosDeTemas['buscar'] = async () => ({
    url: 'https://www.youtube.com/watch?v=abc',
    reproducciones: 12_345_678,
  }),
) {
  let siguiente = 0;
  const modo: ModoJuego = {
    nuevaPartida: () => (siguiente = 0),
    siguienteTema: async () => temas[siguiente++],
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
  };
  TestBed.configureTestingModule({
    providers: [
      PartidaStore,
      { provide: MODO_JUEGO, useValue: modo },
      { provide: CATALOGO_MUSICAL, useValue: musica },
      { provide: ClipPlayerService, useValue: player },
      { provide: VIDEOS_TEMA, useValue: { buscar: buscarVideo } satisfies VideosDeTemas },
    ],
  });
  return { store: TestBed.inject(PartidaStore), player };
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
    expect(store.segundosActuales()).toBe(2);
    expect(player.extender).toHaveBeenCalledWith(2);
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

  it('después de 6 intentos fallidos la ronda se pierde', async () => {
    const { store } = crearStore();
    await store.empezar();
    for (let i = 0; i < 6; i++) store.saltar();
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

  it('si Deezer falla muestra el error y permite reintentar', async () => {
    const { store } = crearStore({
      cargarCatalogo: async () => {
        throw new Error('Deezer caído');
      },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await store.empezar();
    expect(store.estado()).toBe('error');
    expect(store.mensajeError()).toBe('Deezer caído');
  });
});
