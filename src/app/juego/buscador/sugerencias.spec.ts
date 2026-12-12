import { temaDePrueba } from '../../../testing/temas-de-prueba';
import { claveTema } from '../reglas';
import { armarOpciones, buscarSugerencias } from './sugerencias';

const temas = [
  temaDePrueba(1, 'De Música Ligera', 'Soda Stereo'),
  temaDePrueba(2, 'De Música Ligera (En Vivo)', 'Soda Stereo'),
  temaDePrueba(3, 'Música Ligera para Llevar', 'Otra Banda', 2),
  temaDePrueba(4, 'Persiana Americana', 'Soda Stereo'),
  temaDePrueba(5, 'Ji Ji Ji', 'Patricio Rey y sus Redonditos de Ricota', 3),
];
const opciones = armarOpciones(temas);
const nada = new Set<string>();

describe('armarOpciones', () => {
  it('deja una sola versión de cada tema, la más popular', () => {
    expect(opciones.map((o) => o.tema.id)).toEqual([1, 3, 4, 5]);
  });
});

describe('buscarSugerencias', () => {
  it('necesita al menos 2 letras', () => {
    expect(buscarSugerencias(opciones, 'd', nada, 30)).toEqual([]);
  });

  it('busca sin tildes ni mayúsculas, por título o banda', () => {
    expect(buscarSugerencias(opciones, 'MUSICA', nada, 30).map((t) => t.id)).toEqual([3, 1]);
    expect(buscarSugerencias(opciones, 'redonditos', nada, 30).map((t) => t.id)).toEqual([5]);
  });

  it('pide todas las palabras, en cualquier orden', () => {
    expect(buscarSugerencias(opciones, 'soda ligera', nada, 30).map((t) => t.id)).toEqual([1]);
  });

  it('saca los temas ya probados', () => {
    const probados = new Set([claveTema(temas[0])]);
    expect(buscarSugerencias(opciones, 'ligera', probados, 30).map((t) => t.id)).toEqual([3]);
  });

  it('respeta el máximo', () => {
    expect(buscarSugerencias(opciones, 'soda', nada, 1)).toHaveLength(1);
  });
});
