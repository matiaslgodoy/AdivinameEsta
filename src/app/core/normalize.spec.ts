import { normalizar, normalizarTitulo } from './normalize';

describe('normalizarTitulo', () => {
  it('ignora tildes, mayúsculas y versiones', () => {
    expect(normalizarTitulo('Canción para mi muerte (Remasterizado 2003)')).toBe(
      'cancion para mi muerte',
    );
    expect(normalizarTitulo('Tan Solo - En Vivo')).toBe('tan solo');
    expect(normalizarTitulo('Tan solo')).toBe(normalizarTitulo('TAN SOLO [Live]'));
  });

  it('normaliza nombres de artistas', () => {
    expect(normalizar('Charly García')).toBe('charly garcia');
  });
});
