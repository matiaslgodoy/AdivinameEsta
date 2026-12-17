import { porcentajeAcierto, porcentajeTop, promedioIntento, promedioPuntos } from './estadisticas';

/** 16 casilleros (0, 20 … 300) con las cantidades dadas en esos puntajes. */
function puntos(cantidades: Record<number, number>): number[] {
  return Array.from({ length: 16 }, (_, i) => cantidades[i * 20] ?? 0);
}

describe('estadísticas del día', () => {
  it('top: el % que hizo lo mismo o más', () => {
    const p = puntos({ 300: 1, 200: 2, 100: 5, 0: 2 });
    expect(porcentajeTop(p, 300)).toBe(10);
    expect(porcentajeTop(p, 200)).toBe(30);
    expect(porcentajeTop(p, 0)).toBe(100);
  });

  it('top con decimales y sin jugadores', () => {
    expect(porcentajeTop(puntos({ 300: 1, 0: 2 }), 300)).toBe(33.3);
    expect(porcentajeTop(puntos({}), 120)).toBe(100);
  });

  it('promedio de puntos', () => {
    expect(promedioPuntos(puntos({ 300: 1, 100: 1 }))).toBe(200);
    expect(promedioPuntos(puntos({}))).toBeNull();
  });

  it('promedio de intento cuenta solo a los que lo sacaron', () => {
    expect(promedioIntento({ orden: 1, aciertos: [2, 0, 1, 0, 1], noSalio: 10 })).toBe(2.5);
    expect(promedioIntento({ orden: 1, aciertos: [0, 0, 0, 0, 0], noSalio: 3 })).toBeNull();
  });

  it('% de acierto', () => {
    expect(porcentajeAcierto({ orden: 1, aciertos: [1, 1, 0, 0, 1], noSalio: 1 })).toBe(75);
    expect(porcentajeAcierto({ orden: 1, aciertos: [0, 0, 0, 0, 0], noSalio: 0 })).toBe(0);
  });
});
