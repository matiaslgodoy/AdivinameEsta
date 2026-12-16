import { temaDePrueba } from '../../../testing/temas-de-prueba';
import { Artista } from '../../core/catalogo/catalogo-musical';
import { azarDelDia, elegirAlAzarDelDia } from './azar-del-dia';

const artistas: Artista[] = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  nombre: `Banda ${i + 1}`,
  fans: 1000 * (i + 1),
}));
const temasDe = (id: number) =>
  Array.from({ length: 30 }, (_, j) => temaDePrueba(id * 100 + j, `Tema ${j}`, `Banda ${id}`, id));

describe('azarDelDia', () => {
  it('da la misma secuencia para la misma fecha y otra para otra fecha', () => {
    const a = azarDelDia('2026-12-17');
    const b = azarDelDia('2026-12-17');
    const c = azarDelDia('2026-12-18');
    const serieA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(serieA);
    expect([c(), c(), c()]).not.toEqual(serieA);
    expect(serieA.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});

describe('elegirAlAzarDelDia', () => {
  it('es igual para todos ese día, aunque las bandas lleguen en otro orden', () => {
    const uno = elegirAlAzarDelDia('2026-12-17', artistas, temasDe, 3);
    const otro = elegirAlAzarDelDia('2026-12-17', [...artistas].reverse(), temasDe, 3);
    expect(uno.map((t) => t.id)).toEqual(otro.map((t) => t.id));
  });

  it('elige temas de bandas distintas, entre los 25 más populares', () => {
    const temas = elegirAlAzarDelDia('2026-12-17', artistas, temasDe, 3);
    expect(temas).toHaveLength(3);
    expect(new Set(temas.map((t) => t.artista.id)).size).toBe(3);
    expect(temas.every((t) => t.id % 100 < 25)).toBe(true);
  });

  it('cambia de un día al otro', () => {
    const dias = ['2026-12-17', '2026-12-18', '2026-12-19'].map((f) =>
      elegirAlAzarDelDia(f, artistas, temasDe, 3)
        .map((t) => t.id)
        .join(),
    );
    expect(new Set(dias).size).toBe(3);
  });

  it('saltea bandas sin temas', () => {
    const temas = elegirAlAzarDelDia(
      '2026-12-17',
      artistas,
      (id) => (id % 2 ? [] : temasDe(id)),
      3,
    );
    expect(temas).toHaveLength(3);
    expect(temas.every((t) => t.artista.id % 2 === 0)).toBe(true);
  });
});
