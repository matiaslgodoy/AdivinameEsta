import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ARCHIVOS_DICCIONARIO } from './archivos';
import { normalizarPalabra } from './normalizar';

/**
 * Las palabras que se aceptan como intento en Palabrita (sin groserías).
 * Las listas las arma `npm run diccionario`.
 */
export interface Diccionario {
  /** Empieza a bajar la lista de ese largo, si no estaba (para llamarlo apenas se sabe el largo). */
  cargar(largo: number): Promise<void>;
  /**
   * ¿Existe la palabra? Si la lista todavía se está bajando, espera.
   * Si no se pudo bajar (sin conexión la primera vez), dice que sí: mejor aceptar una
   * palabra inventada que trabar la partida.
   */
  existe(palabra: string): Promise<boolean>;
}

export const DICCIONARIO = new InjectionToken<Diccionario>('Diccionario', {
  providedIn: 'root',
  factory: () => inject(DiccionarioEnArchivos),
});

/**
 * Busca `palabra` en `lista`: todas las palabras de ese largo pegadas y ordenadas
 * ("ABACOABAJOABONO…"). Como cada una ocupa `largo` letras, la i-ésima se lee directo
 * y alcanza con una búsqueda binaria: ~15 comparaciones para 25.000 palabras, sin armar
 * ningún arreglo ni Set en memoria.
 */
export function estaEnLista(lista: string, palabra: string): boolean {
  const largo = palabra.length;
  if (largo === 0 || lista.length % largo !== 0) return false;
  let desde = 0;
  let hasta = lista.length / largo - 1;
  while (desde <= hasta) {
    const medio = (desde + hasta) >>> 1;
    const candidata = lista.slice(medio * largo, medio * largo + largo);
    if (candidata === palabra) return true;
    if (candidata < palabra) desde = medio + 1;
    else hasta = medio - 1;
  }
  return false;
}

/** Baja cada lista una sola vez (el service worker y el navegador la guardan después). */
@Injectable({ providedIn: 'root' })
export class DiccionarioEnArchivos implements Diccionario {
  private readonly http = inject(HttpClient);
  /** Por largo: la lista, o null si no se pudo bajar. */
  private readonly listas = new Map<number, Promise<string | null>>();

  async cargar(largo: number): Promise<void> {
    await this.lista(largo);
  }

  async existe(palabra: string): Promise<boolean> {
    const buscada = normalizarPalabra(palabra);
    const lista = await this.lista(buscada.length);
    return lista === null || estaEnLista(lista, buscada);
  }

  private lista(largo: number): Promise<string | null> {
    let lista = this.listas.get(largo);
    if (!lista) {
      const archivo = ARCHIVOS_DICCIONARIO[largo];
      lista = archivo
        ? firstValueFrom(this.http.get(archivo, { responseType: 'text' })).catch(() => {
            this.listas.delete(largo); // que reintente la próxima vez
            return null;
          })
        : Promise.resolve('');
      this.listas.set(largo, lista);
    }
    return lista;
  }
}
