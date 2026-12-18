import { Injectable, inject } from '@angular/core';
import { CATALOGO_MUSICAL } from '../../core/catalogo/catalogo-musical';
import { TEMAS_DEL_DIA, TemaDelDia } from '../../core/temas-del-dia/temas-del-dia';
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

  /**
   * Con temas del día no espera el catálogo (es lo que más tarda la primera vez): cada tema
   * sale de su `/track`, que igual hace falta para el audio. El catálogo sigue bajando aparte.
   * Solo los temas al azar necesitan el catálogo entero.
   */
  private async cargar(fecha: string): Promise<TemaDeRonda[]> {
    const elegidos = await this.repo.delDia(fecha).catch((e) => {
      console.warn('No se pudieron leer los temas del día; salen al azar.', e);
      return [];
    });
    if (elegidos.length === RONDAS) {
      try {
        const temas = await Promise.all(elegidos.map((e) => this.armar(e)));
        // Si alguno no está en el catálogo, se suma al buscador (también cuando el catálogo
        // llegue o se vuelva a cargar): si no, no se podría adivinar.
        this.catalogo.asegurar(temas.map((t) => t.tema));
        return temas;
      } catch (e) {
        console.warn('Un tema del día no está disponible en Deezer; salen al azar.', e);
      }
    }
    await this.catalogo.cargar();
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

  /**
   * El tema y su detalle (audio recién firmado, fecha). Si el catálogo ya está cargado, el
   * tema sale de ahí (es el mismo que muestra el buscador); si no, del detalle.
   */
  private async armar(e: TemaDelDia): Promise<TemaDeRonda> {
    const detalleEn = Date.now();
    const detalle = await this.musica.detalleTema(e.deezerTrackId);
    const tema = this.catalogo.temaPorId(e.deezerTrackId) ?? detalle.tema;
    if (!tema) throw new Error(`Deezer no devolvió el tema ${e.deezerTrackId}`);
    return { tema, anio: e.anio, detalle, detalleEn };
  }
}
