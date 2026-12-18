import { TestBed } from '@angular/core/testing';
import { DICCIONARIO, Diccionario } from './diccionario/diccionario';
import { PALABRA_DEL_DIA, PalabraDelDiaRepo } from './palabra-del-dia';
import { PalabritaStore } from './palabrita.store';
import { PROGRESO_PALABRITA, ProgresoPalabritaLocal } from './progreso-palabrita';

/** localStorage de mentira. */
function almacen(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const datos = new Map<string, string>();
  return {
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => void datos.set(k, v),
    removeItem: (k) => void datos.delete(k),
  };
}

const EXISTEN = new Set(['TEMPLE', 'MANTEL', 'LIENZO', 'CAMINO', 'PALOMA', 'BANANA', 'PIRATA']);

function crear(palabra: string | null = 'AGENTE') {
  const repo = {
    delDia: vi.fn(async () => palabra),
    guardarPartida: vi.fn(async () => undefined),
  } satisfies PalabraDelDiaRepo;
  const diccionario: Diccionario = {
    cargar: vi.fn(async () => undefined),
    existe: vi.fn(async (p: string) => EXISTEN.has(p)),
  };
  const progreso = new ProgresoPalabritaLocal(almacen());
  TestBed.configureTestingModule({
    providers: [
      PalabritaStore,
      { provide: PALABRA_DEL_DIA, useValue: repo },
      { provide: DICCIONARIO, useValue: diccionario },
      { provide: PROGRESO_PALABRITA, useValue: progreso },
    ],
  });
  return { store: TestBed.inject(PalabritaStore), repo, progreso };
}

/** Escribe y manda una palabra, y espera a que se dé vuelta la fila. */
async function probar(store: PalabritaStore, palabra: string): Promise<void> {
  for (const letra of palabra) store.tecla(letra);
  store.tecla('Enter');
  await vi.runAllTimersAsync();
}

/** Escribe y manda, sin avanzar el reloj (para ver el aviso antes de que se borre). */
async function mandar(store: PalabritaStore, palabra: string): Promise<void> {
  for (const letra of palabra) store.tecla(letra);
  store.tecla('Enter');
  await vi.advanceTimersByTimeAsync(0);
}

describe('PalabritaStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('sin palabra cargada para hoy, avisa', async () => {
    const { store } = crear(null);
    await store.iniciar();
    expect(store.estado()).toBe('sin-palabra');
  });

  it('rechaza lo corto, lo inventado y lo repetido, sin gastar intentos', async () => {
    const { store } = crear();
    await store.iniciar();

    await mandar(store, 'TEMP');
    expect(store.aviso()).toBe('Faltan letras');

    store.tecla('Backspace');
    store.tecla('Backspace');
    store.tecla('Backspace');
    store.tecla('Backspace');
    await mandar(store, 'QWERTY');
    expect(store.aviso()).toBe('No conozco esa palabra');
    expect(store.intentos()).toEqual([]);

    for (let i = 0; i < 6; i++) store.tecla('Backspace');
    await probar(store, 'TEMPLE');
    await mandar(store, 'TEMPLE');
    expect(store.aviso()).toBe('Ya probaste esa palabra');
    expect(store.intentos()).toEqual(['TEMPLE']);
  });

  it('no deja escribir más letras que el largo de la palabra; acepta tildes', async () => {
    const { store } = crear();
    await store.iniciar();
    for (const t of ['á', 'g', 'e', 'n', 't', 'e', 'x']) store.tecla(t);
    expect(store.actual()).toBe('AGENTE');
  });

  it('deja elegir cualquier casillero de la fila y escribir ahí', async () => {
    const { store } = crear();
    await store.iniciar();
    store.elegirCasillero(3);
    store.tecla('n');
    expect(store.letras()).toEqual(['', '', '', 'N', '', '']);
    expect(store.cursor()).toBe(4);

    // Con huecos no se puede mandar.
    store.tecla('Enter');
    await vi.advanceTimersByTimeAsync(10);
    expect(store.aviso()).toBe('Faltan letras');
    expect(store.intentos()).toEqual([]);

    // Pisa la letra anotada si escribe encima.
    store.elegirCasillero(0);
    for (const letra of 'AGEX') store.tecla(letra);
    expect(store.letras()).toEqual(['A', 'G', 'E', 'X', '', '']);

    // Borrar: el casillero elegido si tiene letra; si no, el de la izquierda.
    store.tecla('ArrowLeft');
    store.tecla('Backspace');
    expect(store.letras()).toEqual(['A', 'G', 'E', '', '', '']);
    expect(store.cursor()).toBe(3);
    store.tecla('Backspace');
    expect(store.letras()).toEqual(['A', 'G', '', '', '', '']);
    expect(store.cursor()).toBe(2);

    for (const letra of 'ENTE') store.tecla(letra);
    store.tecla('Enter');
    await vi.runAllTimersAsync();
    expect(store.estado()).toBe('gano');
    expect(store.letras()).toEqual(['', '', '', '', '', '']);
  });

  it('al acertar gana, guarda la partida una vez y el teclado queda pintado', async () => {
    const { store, repo, progreso } = crear();
    await store.iniciar();
    await probar(store, 'TEMPLE');
    await probar(store, 'AGENTE');

    expect(store.estado()).toBe('gano');
    expect(store.respuesta()).toBe('AGENTE');
    expect(store.teclado().get('T')).toBe('ok');
    expect(repo.guardarPartida).toHaveBeenCalledExactlyOnceWith(store.fecha(), ['TEMPLE', 'AGENTE']);
    expect(progreso.leer(store.fecha())?.enviada).toBe(true);
  });

  it('el final se muestra recién cuando termina de darse vuelta la fila', async () => {
    const { store } = crear();
    await store.iniciar();
    for (const letra of 'AGENTE') store.tecla(letra);
    store.tecla('Enter');
    await vi.advanceTimersByTimeAsync(10);
    expect(store.partida()).toBe('gano');
    expect(store.estado()).toBe('jugando');
    await vi.runAllTimersAsync();
    expect(store.estado()).toBe('gano');
  });

  it('con 6 intentos errados pierde y recién ahí da la respuesta', async () => {
    const { store, repo } = crear();
    await store.iniciar();
    for (const palabra of ['TEMPLE', 'MANTEL', 'LIENZO', 'CAMINO', 'PALOMA']) await probar(store, palabra);
    expect(store.respuesta()).toBeNull();
    await probar(store, 'BANANA');

    expect(store.estado()).toBe('perdio');
    expect(store.respuesta()).toBe('AGENTE');
    expect(repo.guardarPartida).toHaveBeenCalledOnce();
    // Terminada, ya no acepta más letras.
    store.tecla('A');
    expect(store.actual()).toBe('');
  });

  it('al volver retoma la partida y reintenta guardar si había quedado pendiente', async () => {
    const primera = crear();
    await primera.store.iniciar();
    primera.repo.guardarPartida.mockRejectedValueOnce(new Error('sin conexión'));
    await probar(primera.store, 'AGENTE');
    expect(primera.progreso.leer(primera.store.fecha())?.enviada).toBeFalsy();

    TestBed.resetTestingModule();
    const { store, repo } = crear();
    // Mismo almacén: copio lo guardado.
    (TestBed.inject(PROGRESO_PALABRITA) as ProgresoPalabritaLocal).guardar(
      primera.progreso.leer(primera.store.fecha())!,
    );
    await store.iniciar();
    expect(store.estado()).toBe('gano');
    await vi.runAllTimersAsync();
    expect(repo.guardarPartida).toHaveBeenCalledOnce();
  });
});
