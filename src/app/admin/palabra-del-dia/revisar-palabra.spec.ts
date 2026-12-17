import { otrosDias, revisarPalabra } from './revisar-palabra';

describe('revisarPalabra', () => {
  it('normaliza: mayúsculas, sin tildes, con Ñ', () => {
    expect(revisarPalabra(' árbol ')).toEqual({ palabra: 'ARBOL', error: null });
    expect(revisarPalabra('pingüe')).toEqual({ palabra: 'PINGUE', error: null });
    expect(revisarPalabra('ñandú')).toEqual({ palabra: 'ÑANDU', error: null });
  });

  it('vacía no es error (es "sin palabra")', () => {
    expect(revisarPalabra('  ')).toEqual({ palabra: '', error: null });
  });

  it('pide 5 o 6 letras', () => {
    expect(revisarPalabra('casa').error).toContain('tiene 4');
    expect(revisarPalabra('agentes').error).toContain('tiene 7');
    expect(revisarPalabra('agente').error).toBeNull();
  });

  it('solo letras', () => {
    expect(revisarPalabra('mate 2').error).toContain('Solo letras');
    expect(revisarPalabra('che-bo').error).toContain('Solo letras');
  });
});

describe('otrosDias', () => {
  const guardadas = [
    { fecha: '2026-12-17', palabra: 'AGENTE' },
    { fecha: '2026-12-18', palabra: 'MATES' },
    { fecha: '2027-01-02', palabra: 'AGENTE' },
  ];

  it('da los otros días con la misma palabra, sin contar el que se edita', () => {
    expect(otrosDias('AGENTE', '2026-12-17', guardadas)).toEqual(['2027-01-02']);
    expect(otrosDias('AGENTE', '2026-12-20', guardadas)).toEqual(['2026-12-17', '2027-01-02']);
    expect(otrosDias('BIRRA', '2026-12-20', guardadas)).toEqual([]);
  });
});
