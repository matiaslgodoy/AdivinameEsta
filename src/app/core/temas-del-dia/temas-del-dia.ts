import { InjectionToken } from '@angular/core';

/** Uno de los temas elegidos para un día del modo diario. Solo metadatos: el audio es de Deezer. */
export interface TemaDelDia {
  /** `AAAA-MM-DD` (día de Argentina). */
  fecha: string;
  /** 1, 2 o 3: en qué orden sale en la partida. */
  orden: number;
  deezerTrackId: number;
  titulo: string;
  artista: string;
  anio: number | null;
  /** Par de la dificultad: 1 (muy fácil) … 5 (muy difícil). */
  dificultad: number | null;
}

/** Lo que hace falta para guardar un tema (la fecha y el orden los pone `guardar`). */
export type TemaAGuardar = Omit<TemaDelDia, 'fecha' | 'orden'>;

/** Dónde viven los temas de cada día. Hoy es Supabase; se puede cambiar sin tocar las pantallas. */
export interface TemasDelDiaRepo {
  /** Los temas de un día, en orden (lista vacía si el admin no eligió). Lo usa el juego. */
  delDia(fecha: string): Promise<TemaDelDia[]>;
  /** Temas entre dos fechas (incluidas), ordenados por fecha y orden. */
  listar(desde: string, hasta: string): Promise<TemaDelDia[]>;
  /** Reemplaza los temas del día. Con una lista vacía, el día queda sin selección (sale al azar). */
  guardar(fecha: string, temas: readonly TemaAGuardar[]): Promise<void>;
}

export const TEMAS_DEL_DIA = new InjectionToken<TemasDelDiaRepo>('TemasDelDiaRepo');
