import { leerBandas } from './bandas';

describe('leerBandas', () => {
  it('una por renglón, sin espacios de más ni renglones vacíos', () => {
    expect(leerBandas('  Soda Stereo \n\n Los   Piojos\r\n')).toEqual([
      'Soda Stereo',
      'Los Piojos',
    ]);
  });

  it('saca las repetidas aunque cambien mayúsculas o tildes', () => {
    expect(leerBandas('Serú Girán\nseru giran\nSumo')).toEqual(['Serú Girán', 'Sumo']);
  });
});
