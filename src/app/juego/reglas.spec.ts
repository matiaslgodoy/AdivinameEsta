import { temaDePrueba } from '../../testing/temas-de-prueba';
import {
  claveTema,
  cuadros,
  evaluarIntento,
  resultadoDeRonda,
  segundosDeSalto,
  textoParaCompartir,
} from './reglas';

const objetivo = temaDePrueba(1, 'Persiana Americana', 'Soda Stereo');

describe('evaluarIntento', () => {
  it('acierta con el mismo tema', () => {
    expect(evaluarIntento(objetivo, objetivo)).toBe('acierto');
  });

  it('acierta con otra versión del mismo tema', () => {
    const enVivo = temaDePrueba(2, 'Persiana Americana (En Vivo)', 'Soda Stereo');
    expect(evaluarIntento(enVivo, objetivo)).toBe('acierto');
  });

  it('marca 🟨 si acierta la banda pero no el tema', () => {
    const otro = temaDePrueba(3, 'Nada Personal', 'Soda Stereo');
    expect(evaluarIntento(otro, objetivo)).toBe('artista');
  });

  it('reconoce la banda por nombre aunque cambie el id', () => {
    const otro = temaDePrueba(4, 'Signos', 'Soda Stéreo', 99);
    expect(evaluarIntento(otro, objetivo)).toBe('artista');
  });

  it('es error si no coincide nada', () => {
    const otro = temaDePrueba(5, 'Mañana en el Abasto', 'Sumo', 2);
    expect(evaluarIntento(otro, objetivo)).toBe('error');
  });
});

describe('claveTema', () => {
  it('es igual para versiones del mismo tema', () => {
    const enVivo = temaDePrueba(2, 'Persiana americana - En vivo', 'SODA STEREO');
    expect(claveTema(enVivo)).toBe(claveTema(objetivo));
  });
});

describe('segundosDeSalto', () => {
  it('suma la diferencia hasta el siguiente fragmento', () => {
    expect(segundosDeSalto(0)).toBe(0.5);
    expect(segundosDeSalto(3)).toBe(10);
  });
  it('en el último intento no hay salto', () => {
    expect(segundosDeSalto(4)).toBe(0);
  });
});

describe('resultados', () => {
  it('da los puntos según el intento', () => {
    expect(resultadoDeRonda(objetivo, 0).puntos).toBe(100);
    expect(resultadoDeRonda(objetivo, 4).puntos).toBe(20);
    expect(resultadoDeRonda(objetivo, null).puntos).toBe(0);
  });

  it('arma los cuadritos', () => {
    expect(cuadros(resultadoDeRonda(objetivo, 0))).toBe('🟩⬜⬜⬜⬜');
    expect(cuadros(resultadoDeRonda(objetivo, 2))).toBe('⬛⬛🟩⬜⬜');
    expect(cuadros(resultadoDeRonda(objetivo, null))).toBe('🟥🟥🟥🟥🟥');
  });

  it('arma el texto para compartir', () => {
    const texto = textoParaCompartir(
      [resultadoDeRonda(objetivo, 1), resultadoDeRonda(objetivo, null)],
      '2026-12-17',
    );
    expect(texto).toBe('🎸 AdivinameEsta 17/12 — rock nacional\n80/300\n⬛🟩⬜⬜⬜\n🟥🟥🟥🟥🟥');
  });
});
