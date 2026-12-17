import { InjectionToken } from '@angular/core';

/** Cómo va la partida de Palabrita de un día (para retomarla y no volver a jugarla). */
export interface ProgresoPalabrita {
  fecha: string;
  /** Las palabras ya probadas, en orden. */
  intentos: string[];
  /** La partida terminada ya se guardó en la base. */
  enviada?: boolean;
}

/** Dónde se guarda el progreso y si ya vio las reglas. Hoy, en el navegador. */
export interface ProgresoPalabritaRepo {
  leer(fecha: string): ProgresoPalabrita | null;
  guardar(progreso: ProgresoPalabrita): void;
  /** ¿Ya vio las reglas alguna vez? (el diálogo se abre solo la primera vez). */
  vioLasReglas(): boolean;
  marcarReglasVistas(): void;
}

const CLAVE = 'adiviname-esta:palabrita:v1';
const CLAVE_REGLAS = 'adiviname-esta:palabrita:reglas-vistas';

type Almacen = Pick<Storage, 'getItem' | 'setItem'>;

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

  vioLasReglas(): boolean {
    try {
      return !!this.almacen.getItem(CLAVE_REGLAS);
    } catch {
      return true; // si no se puede leer, mejor no abrir el diálogo cada vez
    }
  }

  marcarReglasVistas(): void {
    this.escribir(CLAVE_REGLAS, new Date().toISOString());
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
