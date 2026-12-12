import { Injectable, inject } from '@angular/core';
import { Tema } from '../../core/catalogo/catalogo-musical';
import { CatalogoJuego } from '../catalogo-juego';
import { claveTema } from '../reglas';
import { ModoJuego } from './modo-juego';

/** Entre cuántos de los temas más populares de la banda se elige (si no, es imposible). */
const TOP_POR_BANDA = 25;

/** Temas al azar: una banda al azar de la lista y uno de sus temas más conocidos. */
@Injectable()
export class ModoLibre implements ModoJuego {
  private readonly catalogo = inject(CatalogoJuego);
  private readonly usados = new Set<string>();

  nuevaPartida(): void {
    this.usados.clear();
  }

  async siguienteTema(): Promise<Tema> {
    const artistas = this.catalogo.artistas();
    for (let i = 0; i < 10 && artistas.length; i++) {
      const artista = alAzar(artistas);
      const candidatos = this.catalogo
        .temasDe(artista.id)
        .slice(0, TOP_POR_BANDA)
        .filter((t) => !this.usados.has(claveTema(t)));
      if (!candidatos.length) continue;
      const tema = alAzar(candidatos);
      this.usados.add(claveTema(tema));
      return tema;
    }
    throw new Error('No encontré temas con preview en Deezer. Probá de nuevo en un rato.');
  }
}

function alAzar<T>(lista: readonly T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}
