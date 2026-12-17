import { Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { EMPTY, Observable } from 'rxjs';

/**
 * Precarga solo las rutas con `data: { precargar: true }` (los juegos), así desde la portada
 * el juego entra al toque, pero el backoffice o el perfil no se bajan si nadie los abre.
 */
@Injectable({ providedIn: 'root' })
export class PrecargaMarcada implements PreloadingStrategy {
  preload(route: Route, cargar: () => Observable<unknown>): Observable<unknown> {
    return route.data?.['precargar'] ? cargar() : EMPTY;
  }
}
