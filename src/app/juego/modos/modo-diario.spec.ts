import { TestBed } from '@angular/core/testing';
import { temaDePrueba } from '../../../testing/temas-de-prueba';
import { CATALOGO_MUSICAL, CatalogoMusical } from '../../core/catalogo/catalogo-musical';
import { CATALOGO_PUBLICADO } from '../../core/catalogo/catalogo-publicado';
import { TEMAS_DEL_DIA, TemaDelDia, TemasDelDiaRepo } from '../../core/temas-del-dia/temas-del-dia';
import { CatalogoJuego } from '../catalogo-juego';
import { elegirAlAzarDelDia } from './azar-del-dia';
import { ModoDiario } from './modo-diario';

const HOY = '2026-12-17';
const artistas = [1, 2, 3, 4].map((id) => ({ id, nombre: `Banda ${id}`, fans: id * 1000 }));
const catalogo = artistas.flatMap((a) =>
  [0, 1, 2].map((j) => temaDePrueba(a.id * 10 + j, `Tema ${j}`, a.nombre, a.id)),
);

function fila(orden: number, id: number, anio: number | null = null): TemaDelDia {
  return { fecha: HOY, orden, deezerTrackId: id, titulo: '', artista: '', anio, dificultad: 3 };
}

/** Como Deezer: el detalle trae el audio recién firmado y el tema entero. */
const detalleDeDeezer: CatalogoMusical['detalleTema'] = async (id) => ({
  preview: `https://audio/${id}-fresco.mp3`,
  tema: catalogo.find((t) => t.id === id),
});

async function crearModo(
  delDia: TemasDelDiaRepo['delDia'],
  detalle: CatalogoMusical['detalleTema'] = detalleDeDeezer,
  { cargarCatalogo = true, cargarCatalogoCon = async () => ({ artistas, temas: catalogo }) } = {},
) {
  const musica: CatalogoMusical = { cargarCatalogo: cargarCatalogoCon, detalleTema: detalle };
  TestBed.configureTestingModule({
    providers: [
      ModoDiario,
      { provide: CATALOGO_MUSICAL, useValue: musica },
      { provide: CATALOGO_PUBLICADO, useValue: { leer: async () => null } },
      { provide: TEMAS_DEL_DIA, useValue: { delDia } as Partial<TemasDelDiaRepo> },
    ],
  });
  if (cargarCatalogo) await TestBed.inject(CatalogoJuego).cargar();
  return TestBed.inject(ModoDiario);
}

const idsDeLaPartida = async (modo: ModoDiario) =>
  Promise.all([0, 1, 2].map(async (i) => (await modo.temaDeRonda(i)).tema.id));

describe('ModoDiario', () => {
  it('juega los temas que eligió el admin, en su orden y con su año', async () => {
    const modo = await crearModo(async () => [fila(1, 21, 1969), fila(2, 10), fila(3, 32)]);
    await modo.prepararPartida(HOY);
    expect(await idsDeLaPartida(modo)).toEqual([21, 10, 32]);
    expect((await modo.temaDeRonda(0)).anio).toBe(1969);
    // Con el audio recién pedido, así la ronda no lo vuelve a pedir.
    expect((await modo.temaDeRonda(0)).detalle?.preview).toBe('https://audio/21-fresco.mp3');
  });

  it('con temas del día no espera el catálogo (que tarda la primera vez)', async () => {
    const modo = await crearModo(
      async () => [fila(1, 21), fila(2, 10), fila(3, 32)],
      detalleDeDeezer,
      { cargarCatalogo: false, cargarCatalogoCon: () => new Promise(() => {}) },
    );
    await modo.prepararPartida(HOY);
    expect(await idsDeLaPartida(modo)).toEqual([21, 10, 32]);
    expect(TestBed.inject(CatalogoJuego).cargado()).toBe(false);
  });

  it('cuando llega el catálogo, suma al buscador los temas del día', async () => {
    let entregar!: () => void;
    const llega = new Promise<void>((r) => (entregar = r));
    const deFuera = temaDePrueba(999, 'Raro', 'Banda 9', 9);
    const modo = await crearModo(
      async () => [fila(1, 999), fila(2, 10), fila(3, 20)],
      async (id) => ({ preview: '', tema: id === 999 ? deFuera : catalogo.find((t) => t.id === id) }),
      {
        cargarCatalogo: false,
        cargarCatalogoCon: async () => {
          await llega;
          return { artistas, temas: catalogo };
        },
      },
    );
    await modo.prepararPartida(HOY);
    const juego = TestBed.inject(CatalogoJuego);
    entregar();
    await juego.cargar();
    await Promise.resolve();
    expect(juego.opciones().some((o) => o.tema.id === 999)).toBe(true);
  });

  it('pide a Deezer el tema que no está en el catálogo', async () => {
    const deFuera = temaDePrueba(999, 'Raro', 'Banda 9', 9);
    const modo = await crearModo(
      async () => [fila(1, 999), fila(2, 10), fila(3, 20)],
      async () => ({ preview: '', tema: deFuera }),
    );
    await modo.prepararPartida(HOY);
    expect((await modo.temaDeRonda(0)).tema).toBe(deFuera);
    // Y se suma al buscador: si no, no habría forma de adivinarlo.
    const opciones = TestBed.inject(CatalogoJuego).opciones();
    expect(opciones.some((o) => o.tema.id === 999)).toBe(true);
  });

  it('sin selección del admin, sale al azar del día (igual para todos)', async () => {
    const modo = await crearModo(async () => []);
    await modo.prepararPartida(HOY);
    const esperados = elegirAlAzarDelDia(
      HOY,
      artistas,
      (id) => catalogo.filter((t) => t.artista.id === id),
      3,
    );
    expect(await idsDeLaPartida(modo)).toEqual(esperados.map((t) => t.id));
  });

  it('si no puede leer la base, también sale al azar del día', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const modo = await crearModo(async () => {
      throw new Error('Supabase pausado');
    });
    await modo.prepararPartida(HOY);
    expect(await idsDeLaPartida(modo)).toHaveLength(3);
  });
});
