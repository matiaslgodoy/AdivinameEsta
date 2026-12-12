import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { temaDePrueba } from '../../testing/temas-de-prueba';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { CATALOGO_MUSICAL, CatalogoMusical, Tema } from '../core/catalogo/catalogo-musical';
import { MODO_JUEGO, ModoJuego } from './modos/modo-juego';
import { PartidaStore } from './partida.store';
import { RONDAS } from './reglas';

const temas = Array.from({ length: RONDAS }, (_, i) =>
  temaDePrueba(i + 1, `Tema ${i + 1}`, 'Soda Stereo'),
);

function crearStore(catalogo: Partial<CatalogoMusical> = {}) {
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
    ],
  });
  return { store: TestBed.inject(PartidaStore), player };
}

const elegido = (t: Tema) => t;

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
      await Promise.resolve();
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
