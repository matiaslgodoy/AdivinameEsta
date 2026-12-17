import { ProgresoPalabritaLocal } from './progreso-palabrita';

function almacen(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const datos = new Map<string, string>();
  return {
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => void datos.set(k, v),
    removeItem: (k) => void datos.delete(k),
  };
}

describe('ProgresoPalabritaLocal: reglas', () => {
  it('por defecto las reglas se muestran', () => {
    expect(new ProgresoPalabritaLocal(almacen()).reglasOcultas()).toBe(false);
  });

  it('recuerda "No volver a ver esto" y se puede deshacer', () => {
    const repo = new ProgresoPalabritaLocal(almacen());
    repo.ocultarReglas(true);
    expect(repo.reglasOcultas()).toBe(true);
    repo.ocultarReglas(false);
    expect(repo.reglasOcultas()).toBe(false);
  });

  it('si el navegador no deja leer, las muestra', () => {
    const roto = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    expect(new ProgresoPalabritaLocal(roto).reglasOcultas()).toBe(false);
  });
});
