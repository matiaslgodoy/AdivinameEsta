import { TestBed } from '@angular/core/testing';
import { temaDePrueba } from '../../testing/temas-de-prueba';
import { CATALOGO_MUSICAL, Catalogo, CatalogoMusical } from '../core/catalogo/catalogo-musical';
import {
  CATALOGO_PUBLICADO,
  CatalogoPublicado,
  CatalogoPublicadoRepo,
} from '../core/catalogo/catalogo-publicado';
import { ARTISTAS } from './artistas';
import { CatalogoJuego } from './catalogo-juego';

const deDeezer: Catalogo = {
  artistas: [{ id: 1, nombre: 'Soda Stereo', fans: 100 }],
  temas: [temaDePrueba(10, 'De música ligera', 'Soda Stereo')],
};

const publicado: CatalogoPublicado = {
  bandas: ['Sumo'],
  artistas: [{ id: 2, nombre: 'Sumo', fans: 50 }],
  temas: [temaDePrueba(20, 'Mañana en el Abasto', 'Sumo', 2)],
  actualizadoEn: '2026-12-17T10:00:00Z',
};

function armar(leer: CatalogoPublicadoRepo['leer']) {
  const cargarCatalogo = vi.fn<CatalogoMusical['cargarCatalogo']>(async () => deDeezer);
  const publicar = vi.fn<CatalogoPublicadoRepo['publicar']>(async () => '2026-12-17T12:00:00Z');
  TestBed.configureTestingModule({
    providers: [
      { provide: CATALOGO_MUSICAL, useValue: { cargarCatalogo } },
      { provide: CATALOGO_PUBLICADO, useValue: { leer, publicar } },
    ],
  });
  return { catalogo: TestBed.inject(CatalogoJuego), cargarCatalogo, publicar };
}

describe('CatalogoJuego', () => {
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));

  it('usa el catálogo publicado sin consultar a Deezer', async () => {
    const { catalogo, cargarCatalogo } = armar(async () => publicado);
    await catalogo.cargar();
    expect(cargarCatalogo).not.toHaveBeenCalled();
    expect(catalogo.artistas()).toEqual(publicado.artistas);
    expect(catalogo.bandas()).toEqual(['Sumo']);
    expect(catalogo.actualizadoEn()).toBe(publicado.actualizadoEn);
    expect(catalogo.temaPorId(20)?.titulo).toBe('Mañana en el Abasto');
  });

  it('si no hay catálogo publicado, lo arma con Deezer y la lista inicial', async () => {
    const { catalogo, cargarCatalogo } = armar(async () => null);
    await catalogo.cargar();
    expect(cargarCatalogo).toHaveBeenCalledWith(ARTISTAS);
    expect(catalogo.temaPorId(10)).toBeDefined();
    expect(catalogo.actualizadoEn()).toBeNull();
  });

  it('si la base falla, también sale con Deezer', async () => {
    const { catalogo, cargarCatalogo } = armar(async () => {
      throw new Error('sin red');
    });
    await catalogo.cargar();
    expect(cargarCatalogo).toHaveBeenCalledOnce();
    expect(catalogo.cargado()).toBe(true);
  });

  it('actualizar pide todo fresco a Deezer y lo publica', async () => {
    const { catalogo, cargarCatalogo, publicar } = armar(async () => publicado);
    await catalogo.cargar();
    await catalogo.actualizar(['Soda Stereo']);
    expect(cargarCatalogo).toHaveBeenCalledWith(['Soda Stereo'], { fresco: true });
    expect(publicar).toHaveBeenCalledWith({ bandas: ['Soda Stereo'], ...deDeezer });
    expect(catalogo.bandas()).toEqual(['Soda Stereo']);
    expect(catalogo.actualizadoEn()).toBe('2026-12-17T12:00:00Z');
    expect(catalogo.temaPorId(10)).toBeDefined();
  });

  it('no publica un catálogo vacío', async () => {
    const { catalogo, cargarCatalogo, publicar } = armar(async () => null);
    cargarCatalogo.mockResolvedValueOnce({ artistas: [], temas: [] });
    await expect(catalogo.actualizar(['Nadie'])).rejects.toThrow();
    expect(publicar).not.toHaveBeenCalled();
  });
});
