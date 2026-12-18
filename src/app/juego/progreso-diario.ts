import { InjectionToken } from '@angular/core';
import { Intento, Resultado } from './reglas';

/** Cómo va la partida de un día: con esto no se puede volver a jugar ni recargar para repetir. */
export interface ProgresoDelDia {
  fecha: string;
  /** Rondas terminadas. Con todas, la partida del día ya se jugó. */
  resultados: Resultado[];
  /** La ronda que quedó a medias (si se recargó la página en medio de un tema). */
  enCurso?: { ronda: number; paso: number; intentos: Intento[] };
  /** La partida terminada ya se guardó en la base (para los resultados de la gente). */
  enviada?: boolean;
}

/** Dónde se guarda el progreso. Hoy en el navegador; con cuenta, más adelante en Supabase. */
export interface ProgresoRepo {
  /** El progreso de esa fecha, o null si todavía no jugó. */
  leer(fecha: string): ProgresoDelDia | null;
  guardar(progreso: ProgresoDelDia): void;
  /** ¿Marcó "No volver a ver esto" en las reglas? Solo en el navegador, nunca en la base. */
  reglasOcultas(): boolean;
  ocultarReglas(ocultar: boolean): void;
}

const CLAVE = 'adiviname-esta:progreso-diario:v1';
const CLAVE_REGLAS = 'adiviname-esta:rock-nacional:reglas-ocultas';

/** Progreso en localStorage. Guarda solo el último día jugado. */
export class ProgresoLocal implements ProgresoRepo {
  constructor(private readonly almacen: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {}

  reglasOcultas(): boolean {
    try {
      return !!this.almacen.getItem(CLAVE_REGLAS);
    } catch {
      return false; // si no se puede leer, se muestran
    }
  }

  ocultarReglas(ocultar: boolean): void {
    try {
      if (ocultar) this.almacen.setItem(CLAVE_REGLAS, '1');
      else this.almacen.removeItem(CLAVE_REGLAS);
    } catch {
      /* bloqueado: no pasa nada */
    }
  }

  leer(fecha: string): ProgresoDelDia | null {
    try {
      const guardado = JSON.parse(this.almacen.getItem(CLAVE) ?? 'null') as ProgresoDelDia | null;
      return guardado?.fecha === fecha ? guardado : null;
    } catch {
      return null;
    }
  }

  guardar(progreso: ProgresoDelDia): void {
    try {
      this.almacen.setItem(CLAVE, JSON.stringify(progreso));
    } catch {
      /* localStorage lleno o bloqueado: se juega igual, sin recordar */
    }
  }
}

export const PROGRESO_DIARIO = new InjectionToken<ProgresoRepo>('ProgresoRepo', {
  providedIn: 'root',
  factory: () => new ProgresoLocal(localStorage),
});
