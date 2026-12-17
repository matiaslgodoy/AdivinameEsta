import {
  EstadoLetra,
  estadoPartida,
  estadoTeclado,
  evaluarIntento,
  letraDeTecla,
  problemaDelIntento,
  textoParaCompartir,
} from './reglas';

/** Los estados de un intento en una línea: v = ok, a = casi, - = no. */
function colores(intento: string, palabra: string): string {
  const letra: Record<EstadoLetra, string> = { ok: 'v', casi: 'a', no: '-' };
  return evaluarIntento(intento, palabra)
    .map((l) => letra[l.estado])
    .join('');
}

describe('evaluarIntento', () => {
  it('acierto completo: todo verde', () => {
    expect(colores('AGENTE', 'AGENTE')).toBe('vvvvvv');
  });

  it('letras en otro lugar en amarillo, las que no están en gris', () => {
    expect(colores('TEMPLE', 'AGENTE')).toBe('aa---v');
    expect(colores('MATES', 'TOMAS')).toBe('aaa-v');
  });

  it('no marca más letras de las que tiene la palabra', () => {
    // AGENTE tiene dos E, las dos en su lugar: las otras cuatro E van en gris.
    expect(colores('EEEEEE', 'AGENTE')).toBe('--v--v');
    // TOMAS tiene una sola A y está en su lugar: la A de adelante queda gris.
    expect(colores('ALTAS', 'TOMAS')).toBe('--avv');
  });

  it('con una letra repetida en el intento y una sola en la palabra, solo una se marca', () => {
    expect(colores('PAPAS', 'SAPOS')).toBe('-vv-v');
    expect(colores('LLAMA', 'PALTA')).toBe('a-a-v');
  });

  it('respeta la Ñ', () => {
    expect(colores('NIÑOS', 'NIÑOS')).toBe('vvvvv');
    expect(colores('NOÑAS', 'NIÑOS')).toBe('vav-v');
  });
});

describe('estadoTeclado', () => {
  it('cada letra queda con el mejor color que tuvo', () => {
    const teclas = estadoTeclado([evaluarIntento('TEMPLE', 'AGENTE'), evaluarIntento('AGENTE', 'AGENTE')]);
    expect(teclas.get('T')).toBe('ok'); // primero amarilla, después verde
    expect(teclas.get('E')).toBe('ok');
    expect(teclas.get('M')).toBe('no');
    expect(teclas.has('Z')).toBe(false);
  });

  it('una gris posterior no le quita el verde', () => {
    const teclas = estadoTeclado([evaluarIntento('AGENTE', 'AGENTE'), evaluarIntento('EEEEEE', 'AGENTE')]);
    expect(teclas.get('E')).toBe('ok');
  });
});

describe('estadoPartida', () => {
  it('gana al acertar, pierde al usar los 6 intentos', () => {
    expect(estadoPartida([], 'MATES')).toBe('jugando');
    expect(estadoPartida(['TOMAS', 'MATES'], 'MATES')).toBe('gano');
    expect(estadoPartida(['A', 'B', 'C', 'D', 'E'], 'MATES')).toBe('jugando');
    expect(estadoPartida(['A', 'B', 'C', 'D', 'E', 'F'], 'MATES')).toBe('perdio');
    expect(estadoPartida(['A', 'B', 'C', 'D', 'E', 'MATES'], 'MATES')).toBe('gano');
  });
});

describe('problemaDelIntento', () => {
  it('pide todas las letras y no deja repetir', () => {
    expect(problemaDelIntento('MATE', 5, [])).toBe('faltan-letras');
    expect(problemaDelIntento('MATES', 5, ['MATES'])).toBe('repetido');
    expect(problemaDelIntento('MATES', 5, ['TOMAS'])).toBeNull();
  });
});

describe('letraDeTecla', () => {
  it('acepta letras con o sin tilde y la Ñ', () => {
    expect(letraDeTecla('a')).toBe('A');
    expect(letraDeTecla('Á')).toBe('A');
    expect(letraDeTecla('ñ')).toBe('Ñ');
    expect(letraDeTecla('ü')).toBe('U');
  });

  it('ignora lo que no es letra', () => {
    for (const tecla of ['Enter', 'Backspace', '1', ' ', '-', 'Shift']) {
      expect(letraDeTecla(tecla)).toBeNull();
    }
  });
});

describe('textoParaCompartir', () => {
  it('cuadritos sin spoilers y el intento en que la sacó', () => {
    const intentos = [evaluarIntento('TEMPLE', 'AGENTE'), evaluarIntento('AGENTE', 'AGENTE')];
    expect(textoParaCompartir(intentos, true, '2026-12-17')).toBe(
      '🔠 AdivinameEsta 17/12 — Palabrita 2/6\n🟨🟨⬛⬛⬛🟩\n🟩🟩🟩🟩🟩🟩',
    );
  });

  it('si no la sacó, X/6', () => {
    const intentos = Array.from({ length: 6 }, () => evaluarIntento('TEMPLE', 'AGENTE'));
    expect(textoParaCompartir(intentos, false, '2026-12-17')).toMatch(/^🔠 AdivinameEsta 17\/12 — Palabrita X\/6\n/);
  });
});
