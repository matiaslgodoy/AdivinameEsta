import { calcularDificultad, numeroRedondo } from './dificultad';

describe('calcularDificultad', () => {
  const lista = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  it('la banda con más fans es muy fácil', () => {
    expect(calcularDificultad(100, lista).nombre).toBe('Muy fácil');
  });
  it('la banda con menos fans es muy difícil', () => {
    expect(calcularDificultad(10, lista).nombre).toBe('Muy difícil');
  });
  it('una del medio es media', () => {
    expect(calcularDificultad(50, lista).nombre).toBe('Medio');
  });
});

describe('numeroRedondo', () => {
  it('redondea en formato corto', () => {
    expect(numeroRedondo(1_234_567)).toBe('1,2 M');
    expect(numeroRedondo(352_400)).toBe('352 mil');
    expect(numeroRedondo(5_300)).toBe('5,3 mil');
    expect(numeroRedondo(15_000_000)).toBe('15 M');
  });
});
