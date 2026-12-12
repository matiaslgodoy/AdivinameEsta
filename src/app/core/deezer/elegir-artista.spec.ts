import { DeezerArtist } from './deezer-tipos';
import { elegirArtista } from './elegir-artista';

const artista = (id: number, name: string, nb_fan: number): DeezerArtist => ({ id, name, nb_fan });

describe('elegirArtista', () => {
  it('prefiere el perfil con fans aunque el nombre exacto tenga o no el artículo', () => {
    // Resultados reales de Deezer para "Enanitos Verdes"
    const resultados = [
      artista(133049, 'Los Enanitos Verdes', 1_012_889),
      artista(412374021, 'Enanitos Verdes', 0),
      artista(8548, 'Hombres G', 947_083),
    ];
    expect(elegirArtista('Enanitos Verdes', resultados)?.id).toBe(133049);
  });

  it('elige el de más fans entre perfiles con el mismo nombre', () => {
    // Resultados reales de Deezer para "Los Ratones Paranoicos"
    const resultados = [
      artista(112389, 'Ratones Paranoicos', 16_905),
      artista(4190247, 'Los Ratones Paranoicos', 6_262),
      artista(11518613, 'Indio Solari', 33_485),
    ];
    expect(elegirArtista('Los Ratones Paranoicos', resultados)?.id).toBe(112389);
  });

  it('ignora tildes y mayúsculas', () => {
    const resultados = [artista(1, 'Otra', 999_999), artista(103602, 'Seru Giran', 50_110)];
    expect(elegirArtista('Serú Girán', resultados)?.id).toBe(103602);
  });

  it('si ninguno coincide, se queda con el primero', () => {
    expect(elegirArtista('Nadie', [artista(1, 'Alguien', 10)])?.id).toBe(1);
    expect(elegirArtista('Nadie', [])).toBeNull();
  });
});
