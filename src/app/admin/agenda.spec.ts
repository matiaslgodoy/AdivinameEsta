import { TemaDelDia } from '../core/temas-del-dia/temas-del-dia';
import {
  Eleccion,
  armarAgenda,
  eleccionesDelDia,
  hayCambios,
  mover,
  otrasFechas,
  sePuedeGuardar,
} from './agenda';

function tema(fecha: string, orden: number, id: number, titulo: string, artista = 'Soda Stereo') {
  return {
    fecha,
    orden,
    deezerTrackId: id,
    titulo,
    artista,
    anio: 1986,
    dificultad: 2,
  } satisfies TemaDelDia;
}

const guardados: TemaDelDia[] = [
  tema('2026-12-17', 2, 20, 'Persiana americana'),
  tema('2026-12-17', 1, 10, 'De música ligera'),
  tema('2026-12-17', 3, 30, 'Mañana en el Abasto', 'Sumo'),
  tema('2026-12-19', 1, 40, 'Seguir viviendo sin tu amor', 'Luis Alberto Spinetta'),
  tema('2026-12-02', 1, 11, 'De Música Ligera - En vivo'),
];

describe('armarAgenda', () => {
  it('cuenta los temas de cada día desde la fecha pedida', () => {
    expect(armarAgenda('2026-12-16', 4, guardados)).toEqual([
      { fecha: '2026-12-16', cantidad: 0 },
      { fecha: '2026-12-17', cantidad: 3 },
      { fecha: '2026-12-18', cantidad: 0 },
      { fecha: '2026-12-19', cantidad: 1 },
    ]);
  });
});

describe('eleccionesDelDia', () => {
  it('devuelve los temas del día en orden', () => {
    expect(eleccionesDelDia('2026-12-17', guardados).map((e) => e.deezerTrackId)).toEqual([
      10, 20, 30,
    ]);
    expect(eleccionesDelDia('2026-12-18', guardados)).toEqual([]);
  });
});

describe('otrasFechas', () => {
  it('encuentra el mismo tema en otra fecha, aunque sea otra versión', () => {
    const e = { titulo: 'De música ligera', artista: 'Soda Stereo' };
    expect(otrasFechas(e, '2026-12-17', guardados)).toEqual(['2026-12-02']);
  });
  it('no cuenta el mismo día ni temas de otra banda', () => {
    expect(
      otrasFechas(
        { titulo: 'Persiana americana', artista: 'Soda Stereo' },
        '2026-12-17',
        guardados,
      ),
    ).toEqual([]);
    expect(
      otrasFechas({ titulo: 'De música ligera', artista: 'Otra' }, '2026-12-20', guardados),
    ).toEqual([]);
  });
});

describe('hayCambios', () => {
  const base = eleccionesDelDia('2026-12-17', guardados);
  it('no hay cambios con los mismos temas en el mismo orden', () => {
    expect(
      hayCambios(
        base.map((e) => ({ ...e, tapa: 'x' })),
        base,
      ),
    ).toBe(false);
  });
  it('detecta orden distinto, temas de menos y año corregido', () => {
    expect(hayCambios(mover(base, 0, 1), base)).toBe(true);
    expect(hayCambios(base.slice(1), base)).toBe(true);
    expect(hayCambios([{ ...base[0], anio: 1990 }, base[1], base[2]], base)).toBe(true);
  });
});

describe('mover', () => {
  it('intercambia con el vecino y no se sale de la lista', () => {
    expect(mover([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
    expect(mover([1, 2, 3], 1, 1)).toEqual([1, 3, 2]);
    expect(mover([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(mover([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
});

describe('sePuedeGuardar', () => {
  const e = {} as Eleccion;
  it('con los 3 temas o vacío (sale al azar)', () => {
    expect(sePuedeGuardar([e, e, e])).toBe(true);
    expect(sePuedeGuardar([])).toBe(true);
    expect(sePuedeGuardar([e, e])).toBe(false);
  });
});
