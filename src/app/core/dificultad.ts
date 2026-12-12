export interface Nivel {
  nombre: string;
  /** Intento en el que "debería" salir, como en el par del golf. */
  par: number;
  color: string;
}

export const NIVELES: readonly Nivel[] = [
  { nombre: 'Muy fácil', par: 1, color: '#3fb96b' },
  { nombre: 'Fácil', par: 2, color: '#8bc34a' },
  { nombre: 'Medio', par: 3, color: '#e8b931' },
  { nombre: 'Difícil', par: 4, color: '#f08a3c' },
  { nombre: 'Muy difícil', par: 5, color: '#d9534f' },
];

/**
 * Dificultad según qué tan conocida es la banda, comparada con el resto de la lista:
 * se reparte en quintiles por cantidad de fans en Deezer.
 */
export function calcularDificultad(fans: number, fansDeLaLista: readonly number[]): Nivel {
  const otros = fansDeLaLista.filter((f) => f > 0);
  if (!otros.length) return NIVELES[2];
  const menos = otros.filter((f) => f < fans).length;
  const percentil = menos / otros.length; // 0 = la menos conocida, ~1 = la más conocida
  const indice = 4 - Math.min(4, Math.floor(percentil * 5));
  return NIVELES[indice];
}

/** 1234567 → "1,2 M", 352400 → "352 mil", 5300 → "5,3 mil". */
export function numeroRedondo(n: number): string {
  const fmt = (v: number) =>
    v.toLocaleString('es-AR', { maximumFractionDigits: v < 10 ? 1 : 0 });
  if (n >= 1_000_000) return `${fmt(n / 1_000_000)} M`;
  if (n >= 1_000) return `${fmt(n / 1_000)} mil`;
  return fmt(n);
}
