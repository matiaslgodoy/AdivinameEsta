import { InjectionToken } from '@angular/core';

/** Cómo va la partida de Palabrita de un día (para retomarla y no volver a jugarla). */
export interface ProgresoPalabrita {
  fecha: string;
  /** Las palabras ya probadas, en orden. */
  intentos: string[];
  /** La partida terminada ya se guardó en la base. */
  enviada?: boolean;
}

/** Dónde se guarda el progreso y si ocultar las reglas. Hoy, en el navegador (nunca en la base). */
export interface ProgresoPalabritaRepo {
  leer(fecha: string): ProgresoPalabrita | null;
  guardar(progreso: ProgresoPalabrita): void;
  /** ¿Marcó "No volver a ver esto"? (si no, las reglas se abren cada vez que entra). */
  reglasOcultas(): boolean;
  ocultarReglas(ocultar: boolean): void;
}

const CLAVE = 'adiviname-esta:palabrita:v1';
const CLAVE_REGLAS = 'adiviname-esta:palabrita:reglas-ocultas';

type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** En localStorage. Guarda solo el último día jugado. */
export class ProgresoPalabritaLocal implements ProgresoPalabritaRepo {
  constructor(private readonly almacen: Almacen) {}

  leer(fecha: string): ProgresoPalabrita | null {
    try {
      const guardado = JSON.parse(this.almacen.getItem(CLAVE) ?? 'null') as ProgresoPalabrita | null;
      return guardado?.fecha === fecha && Array.isArray(guardado.intentos) ? guardado : null;
    } catch {
      return null;
    }
  }

  guardar(progreso: ProgresoPalabrita): void {
    this.escribir(CLAVE, JSON.stringify(progreso));
  }

  reglasOcultas(): boolean {
    try {
      return !!this.almacen.getItem(CLAVE_REGLAS);
    } catch {
      return false; // si no se puede leer, se muestran (como a cualquiera que no eligió ocultarlas)
    }
  }

  ocultarReglas(ocultar: boolean): void {
    if (ocultar) {
      this.escribir(CLAVE_REGLAS, '1');
      return;
    }
    try {
      this.almacen.removeItem(CLAVE_REGLAS);
    } catch {
      /* bloqueado: no pasa nada */
    }
  }

  private escribir(clave: string, valor: string): void {
    try {
      this.almacen.setItem(clave, valor);
    } catch {
      /* localStorage lleno o bloqueado: se juega igual, sin recordar */
    }
  }
}

export const PROGRESO_PALABRITA = new InjectionToken<ProgresoPalabritaRepo>('ProgresoPalabritaRepo', {
  providedIn: 'root',
  factory: () => new ProgresoPalabritaLocal(localStorage),
});
