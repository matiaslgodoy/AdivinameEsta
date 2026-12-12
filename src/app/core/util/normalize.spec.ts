import { limpiarTitulo, normalizar, normalizarTitulo } from './normalize';

describe('normalizarTitulo', () => {
  it('ignora tildes, mayúsculas y versiones', () => {
    expect(normalizarTitulo('Canción para mi muerte (Remasterizado 2003)')).toBe(
      'cancion para mi muerte',
    );
    expect(normalizarTitulo('Tan Solo - En Vivo')).toBe('tan solo');
    expect(normalizarTitulo('Tan solo')).toBe(normalizarTitulo('TAN SOLO [Live]'));
  });

  it('reconoce versiones escritas sin paréntesis (como las de Deezer)', () => {
    const original = normalizarTitulo('Persiana Americana');
    for (const version of [
      'Persiana Americana Remasterizado 2007',
      'Persiana Americana Me Verás Volver Gira 2007',
      'Persiana Americana MTV Unplugged',
      'Persiana Americana En Vivo',
      'Persiana Americana Live',
      'Persiana Americana Album Version',
      'Persiana Americana Remastered 2001',
      'Persiana Americana (En Vivo',
    ]) {
      expect(normalizarTitulo(version), version).toBe(original);
    }
    expect(normalizarTitulo('En la Ciudad de la Furia En Vivo Me Verás Volver Gira 2007')).toBe(
      'en la ciudad de la furia',
    );
  });

  it('no confunde palabras parecidas', () => {
    expect(normalizarTitulo('Vivo')).toBe('vivo');
    expect(normalizarTitulo('Yendo De La Cama Al Living')).toBe('yendo de la cama al living');
    expect(normalizarTitulo('Razón de Vivir')).toBe('razon de vivir');
  });
});

describe('limpiarTitulo', () => {
  it('saca la versión y respeta mayúsculas, tildes y paréntesis propios del tema', () => {
    expect(limpiarTitulo('De Música Ligera Remasterizado 2007')).toBe('De Música Ligera');
    expect(limpiarTitulo('Lo Que Sangra (La Cúpula) Remasterizado 2007')).toBe(
      'Lo Que Sangra (La Cúpula)',
    );
    expect(
      limpiarTitulo('Té para Tres (En Vivo Estadio Vélez Sarsfield) (feat. Gustavo Cerati)'),
    ).toBe('Té para Tres (feat. Gustavo Cerati)');
    expect(limpiarTitulo('En la Ciudad de la Furia En Vivo Me Verás Volver Gira 2007')).toBe(
      'En la Ciudad de la Furia',
    );
    expect(limpiarTitulo('Atmósfera Pesada Album Version')).toBe('Atmósfera Pesada');
    expect(limpiarTitulo('Luna de Miel en la Mano (En Vivo')).toBe('Luna de Miel en la Mano');
    expect(limpiarTitulo("El Satánico Dr. Cadillac (Versión '93) Remasterizado 2008")).toBe(
      'El Satánico Dr. Cadillac',
    );
  });

  it('deja igual los títulos sin versión', () => {
    expect(limpiarTitulo('Ando Ganas (Llora Llora)')).toBe('Ando Ganas (Llora Llora)');
    expect(limpiarTitulo('Vivo')).toBe('Vivo');
    expect(limpiarTitulo('Yendo De La Cama Al Living')).toBe('Yendo De La Cama Al Living');
  });
});

describe('normalizar', () => {
  it('normaliza nombres de artistas', () => {
    expect(normalizar('Charly García')).toBe('charly garcia');
  });
});
