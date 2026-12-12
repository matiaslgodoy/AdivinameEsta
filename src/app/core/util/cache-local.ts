/** Guarda datos en localStorage con fecha, para descartarlos cuando vencen. */

interface Guardado<T> {
  fecha: number;
  datos: T;
}

/** Devuelve lo guardado si existe y no pasó `duracionMs`; si no, null. */
export function leerCache<T>(clave: string, duracionMs: number): T | null {
  try {
    const texto = localStorage.getItem(clave);
    if (!texto) return null;
    const guardado = JSON.parse(texto) as Guardado<T>;
    return Date.now() - guardado.fecha < duracionMs ? guardado.datos : null;
  } catch {
    return null;
  }
}

export function guardarCache<T>(clave: string, datos: T): void {
  try {
    localStorage.setItem(clave, JSON.stringify({ fecha: Date.now(), datos } satisfies Guardado<T>));
  } catch {
    /* sin espacio o localStorage bloqueado: seguimos sin caché */
  }
}
