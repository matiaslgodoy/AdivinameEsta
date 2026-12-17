import { Injectable, inject } from '@angular/core';
import { CATALOGO_MUSICAL, Tema } from '../../core/catalogo/catalogo-musical';
import { TEMAS_DEL_DIA } from '../../core/temas-del-dia/temas-del-dia';
import { CatalogoJuego } from '../catalogo-juego';
import { RONDAS } from '../reglas';
import { elegirAlAzarDelDia } from './azar-del-dia';
import { ModoJuego, TemaDeRonda } from './modo-juego';

/**
 * Los temas del día: los que eligió el admin en el backoffice, iguales para todos.
 * Si ese día no tiene selección (o no se pudo leer), salen "al azar" pero con una semilla
 * que depende de la fecha, así todos escuchan los mismos.
 */
@Injectable()
export class ModoDiario implements ModoJuego {
  private readonly catalogo = inject(CatalogoJuego);
  private readonly repo = inject(TEMAS_DEL_DIA);
  private readonly musica = inject(CATALOGO_MUSICAL);

  private fecha = '';
  private temas: Promise<TemaDeRonda[]> | null = null;

  async prepararPartida(fecha: string): Promise<void> {
    if (fecha !== this.fecha || !this.temas) {
      this.fecha = fecha;
      this.temas = this.cargar(fecha);
    }
    try {
      await this.temas;
    } catch (e) {
      this.temas = null; // para que "Reintentar" vuelva a probar
      throw e;
    }
  }

  async temaDeRonda(i: number): Promise<TemaDeRonda> {
    if (!this.temas) throw new Error('La partida no está preparada.');
    const tema = (await this.temas)[i];
    if (!tema) throw new Error('Hoy no hay más temas.');
    return tema;
  }

  private async cargar(fecha: string): Promise<TemaDeRonda[]> {
    // Los temas del día (Supabase) se piden mientras se arma el catálogo (Deezer).
    const [elegidos] = await Promise.all([
      this.repo.delDia(fecha).catch((e) => {
        console.warn('No se pudieron leer los temas del día; salen al azar.', e);
        return [];
      }),
      this.catalogo.cargar(),
    ]);
    if (elegidos.length === RONDAS) {
      try {
        const temas = await Promise.all(
          elegidos.map(async (e) => ({ tema: await this.buscar(e.deezerTrackId), anio: e.anio })),
        );
        // Si alguno no estaba en el catálogo, se suma al buscador: si no, no se podría adivinar.
        this.catalogo.asegurar(temas.map((t) => t.tema));
        return temas;
      } catch (e) {
        console.warn('Un tema del día no está disponible en Deezer; salen al azar.', e);
      }
    }
    const temas = elegirAlAzarDelDia(
      fecha,
      this.catalogo.artistas(),
      (id) => this.catalogo.temasDe(id),
      RONDAS,
    );
    if (temas.length < RONDAS) {
      throw new Error('No encontré temas con preview en Deezer. Probá de nuevo en un rato.');
    }
    return temas.map((tema) => ({ tema }));
  }

  /** Casi siempre está en el catálogo (el admin elige de ahí); si no, se pide a Deezer. */
  private async buscar(id: number): Promise<Tema> {
    const enCatalogo = this.catalogo.temaPorId(id);
    if (enCatalogo) return enCatalogo;
    const { tema } = await this.musica.detalleTema(id);
    if (!tema) throw new Error(`Deezer no devolvió el tema ${id}`);
    return tema;
  }
}
