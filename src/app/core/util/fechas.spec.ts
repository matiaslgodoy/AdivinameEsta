import { fechaCorta, fechaLarga, hoyAR, sumarDias } from './fechas';

describe('hoyAR', () => {
  it('usa el día de Buenos Aires, no el de UTC', () => {
    // 01:30 UTC del 17 = 22:30 del 16 en Argentina.
    expect(hoyAR(new Date('2026-12-17T01:30:00Z'))).toBe('2026-12-16');
    expect(hoyAR(new Date('2026-12-17T03:30:00Z'))).toBe('2026-12-17');
  });
});

describe('sumarDias', () => {
  it('cruza meses y años', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2027-03-01', -1)).toBe('2027-02-28');
    expect(sumarDias('2026-12-16', 0)).toBe('2026-12-16');
  });
});

describe('formato', () => {
  it('fecha corta y larga en castellano', () => {
    expect(fechaCorta('2026-12-17')).toBe('jue 17/12');
    expect(fechaLarga('2026-12-17')).toBe('jueves, 17 de diciembre');
  });
});
