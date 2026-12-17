import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Sesion } from '../core/auth/sesion';
import { ClipPlayerService } from '../core/audio/clip-player.service';
import { CATALOGO_MUSICAL, Tema } from '../core/catalogo/catalogo-musical';
import { TEMAS_DEL_DIA, TemaDelDia } from '../core/temas-del-dia/temas-del-dia';
import { fechaCorta, fechaLarga, hoyAR, sumarDias } from '../core/util/fechas';
import { Buscador } from '../juego/buscador/buscador';
import { CatalogoJuego } from '../juego/catalogo-juego';
import { NIVELES, calcularDificultad, numeroRedondo } from '../juego/dificultad';
import { DURACION_TOTAL, PASOS, RONDAS, clave } from '../juego/reglas';
import { SegundosPipe } from '../juego/segundos.pipe';
import {
  Eleccion,
  armarAgenda,
  eleccionesDelDia,
  hayCambios,
  mover,
  otrasFechas,
  sePuedeGuardar,
} from './agenda';
import { AgendaDias, DiaDeAgenda } from './agenda-dias/agenda-dias';
import { leerBandas } from './bandas';
import { PalabraDelDiaAdmin } from './palabra-del-dia/palabra-del-dia-admin';

/** Días que se ven en la agenda (desde hoy). */
const DIAS_AGENDA = 14;
/** Hacia atrás y hacia adelante: para avisar si un tema se repite y para elegir con tiempo. */
const DIAS_HISTORIAL = 90;
const DIAS_FUTURO = 365;

/** Backoffice: el admin elige, escucha y ordena los temas de cada día. */
@Component({
  selector: 'app-admin',
  imports: [RouterLink, Buscador, SegundosPipe, AgendaDias, PalabraDelDiaAdmin],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnDestroy {
  private readonly repo = inject(TEMAS_DEL_DIA);
  private readonly musica = inject(CATALOGO_MUSICAL);
  protected readonly catalogo = inject(CatalogoJuego);
  protected readonly player = inject(ClipPlayerService);
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);

  protected readonly RONDAS = RONDAS;
  protected readonly PRIMER_PASO = PASOS[0];
  protected readonly DURACION_TOTAL = DURACION_TOTAL;
  protected readonly NIVELES = NIVELES;
  protected readonly fechaLarga = fechaLarga;

  protected readonly hoy = hoyAR();
  protected readonly maximo = sumarDias(this.hoy, DIAS_FUTURO);
  protected readonly fecha = signal(sumarDias(this.hoy, 1));
  private readonly guardados = signal<TemaDelDia[]>([]);
  protected readonly seleccion = signal<Eleccion[]>([]);

  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly error = signal('');
  protected readonly guardando = signal(false);
  protected readonly aviso = signal<{ tipo: 'ok' | 'mal'; texto: string } | null>(null);
  /** Id del tema que se está escuchando. */
  protected readonly sonando = signal<number | null>(null);
  /** Años que se están pidiendo a Deezer (se esperan antes de guardar). */
  private readonly aniosPendientes = new Map<number, Promise<void>>();

  protected readonly agenda = computed(() =>
    armarAgenda(this.hoy, DIAS_AGENDA, this.guardados()).map(
      ({ fecha, cantidad }): DiaDeAgenda => ({
        fecha,
        detalle: cantidad ? `${cantidad}/${RONDAS}` : 'al azar',
        completo: cantidad === RONDAS,
      }),
    ),
  );
  private readonly guardadaDelDia = computed(() =>
    eleccionesDelDia(this.fecha(), this.guardados()),
  );
  protected readonly cambios = computed(() => hayCambios(this.seleccion(), this.guardadaDelDia()));
  protected readonly puedeGuardar = computed(
    () => this.cambios() && sePuedeGuardar(this.seleccion()) && !this.guardando(),
  );
  protected readonly completa = computed(() => this.seleccion().length >= RONDAS);
  /** Números de los lugares que faltan llenar (ej. [3] si ya hay 2). */
  protected readonly lugaresLibres = computed(() => {
    const ocupados = this.seleccion().length;
    return Array.from({ length: Math.max(0, RONDAS - ocupados) }, (_, i) => ocupados + i + 1);
  });
  protected readonly excluidas = computed(
    () => new Set(this.seleccion().map((e) => clave(e.titulo, e.artista))),
  );

  /** Editor del catálogo: una banda por renglón. */
  protected readonly textoBandas = signal('');
  protected readonly actualizandoCatalogo = signal(false);
  protected readonly avisoCatalogo = signal<{ tipo: 'ok' | 'mal'; texto: string } | null>(null);
  private readonly bandasEscritas = computed(() => leerBandas(this.textoBandas()));
  protected readonly cantidadBandas = computed(() => this.bandasEscritas().length);
  protected readonly bandasCambiadas = computed(
    () => this.bandasEscritas().join('\n') !== this.catalogo.bandas().join('\n'),
  );
  /** Bandas del catálogo con sus fans en Deezer, para revisar que haya tomado el perfil correcto. */
  protected readonly artistasDelCatalogo = computed(() =>
    [...this.catalogo.artistas()].sort((a, b) => b.fans - a.fans),
  );
  protected readonly numeroRedondo = numeroRedondo;

  constructor() {
    void this.cargar();
  }

  protected async salir(): Promise<void> {
    this.player.detener();
    await this.sesion.cerrarSesion();
    await this.router.navigateByUrl('/');
  }

  ngOnDestroy(): void {
    this.player.detener();
  }

  protected async cargar(): Promise<void> {
    this.estado.set('cargando');
    try {
      await Promise.all([this.catalogo.cargar(), this.recargarGuardados()]);
      this.textoBandas.set(this.catalogo.bandas().join('\n'));
      this.mostrarDia(this.fecha());
      this.estado.set('listo');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo cargar el backoffice.');
      this.estado.set('error');
    }
  }

  protected elegirFecha(fecha: string): void {
    if (!fecha || fecha === this.fecha() || fecha < this.hoy) return;
    if (this.cambios() && !confirm('Tenés cambios sin guardar en este día. ¿Los descartás?')) {
      return;
    }
    this.mostrarDia(fecha);
  }

  protected agregar(tema: Tema): void {
    if (this.completa()) return;
    const artistas = this.catalogo.artistas();
    const fans = artistas.find((a) => a.id === tema.artista.id)?.fans ?? 0;
    const nivel = calcularDificultad(
      fans,
      artistas.map((a) => a.fans),
    );
    this.seleccion.update((lista) => [
      ...lista,
      {
        deezerTrackId: tema.id,
        titulo: tema.titulo,
        artista: tema.artista.nombre,
        anio: null,
        dificultad: nivel.par,
        tapa: tema.album.tapa,
      },
    ]);
    this.aniosPendientes.set(tema.id, this.completarAnio(tema.id));
  }

  protected quitar(i: number): void {
    this.aniosPendientes.delete(this.seleccion()[i]?.deezerTrackId);
    this.seleccion.update((lista) => lista.filter((_, j) => j !== i));
  }

  protected mover(i: number, direccion: -1 | 1): void {
    this.seleccion.update((lista) => mover(lista, i, direccion));
  }

  /** Deezer a veces da el año de una reedición o un compilado: el admin lo puede corregir. */
  protected cambiarAnio(i: number, texto: string): void {
    const n = Number(texto);
    const anio = texto && Number.isInteger(n) && n >= 1900 && n <= 2100 ? n : null;
    this.aniosPendientes.delete(this.seleccion()[i]?.deezerTrackId);
    this.seleccion.update((lista) => lista.map((e, j) => (j === i ? { ...e, anio } : e)));
  }

  protected vaciar(): void {
    this.seleccion.set([]);
  }

  protected descartar(): void {
    this.mostrarDia(this.fecha());
  }

  protected async escuchar(e: Eleccion, segundos: number): Promise<void> {
    if (this.sonando() === e.deezerTrackId && this.player.sonando()) {
      this.player.detener();
      this.sonando.set(null);
      return;
    }
    this.player.detener();
    this.sonando.set(e.deezerTrackId);
    try {
      // La URL del preview vence: se pide fresca cada vez.
      const { preview } = await this.musica.detalleTema(e.deezerTrackId);
      if (this.sonando() !== e.deezerTrackId) return;
      await this.player.cargar(preview);
      if (this.sonando() !== e.deezerTrackId) return;
      await this.player.reproducir(segundos);
    } catch {
      this.aviso.set({ tipo: 'mal', texto: `No se pudo cargar el audio de "${e.titulo}".` });
    } finally {
      if (this.sonando() === e.deezerTrackId) this.sonando.set(null);
    }
  }

  protected async guardar(): Promise<void> {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.aviso.set(null);
    const fecha = this.fecha();
    try {
      await Promise.all(this.aniosPendientes.values());
      const temas = this.seleccion().map(({ tapa: _tapa, ...tema }) => tema);
      await this.repo.guardar(fecha, temas);
      await this.recargarGuardados();
      this.aviso.set({
        tipo: 'ok',
        texto: temas.length
          ? `¡Listo! Quedaron los temas del ${fechaLarga(fecha)}.`
          : `Listo: el ${fechaLarga(fecha)} sale al azar.`,
      });
    } catch (e) {
      this.aviso.set({
        tipo: 'mal',
        texto: e instanceof Error ? e.message : 'No se pudo guardar.',
      });
    } finally {
      this.guardando.set(false);
    }
  }

  /**
   * Arma el catálogo con Deezer (unas 60 consultas, una sola vez) y lo publica en la base:
   * desde ahí los jugadores lo leen sin consultar a Deezer.
   */
  protected async actualizarCatalogo(): Promise<void> {
    const bandas = this.bandasEscritas();
    if (!bandas.length || this.actualizandoCatalogo()) return;
    this.actualizandoCatalogo.set(true);
    this.avisoCatalogo.set(null);
    try {
      await this.catalogo.actualizar(bandas);
      this.textoBandas.set(bandas.join('\n'));
      const encontradas = this.catalogo.artistas().length;
      const faltan = bandas.length - encontradas;
      this.avisoCatalogo.set({
        tipo: faltan ? 'mal' : 'ok',
        texto:
          `¡Listo! Catálogo publicado: ${encontradas} bandas y ${this.catalogo.cantidadTemas()} temas.` +
          (faltan ? ` Ojo: ${faltan} no aparecieron en Deezer (revisá cómo están escritas).` : ''),
      });
    } catch (e) {
      this.avisoCatalogo.set({
        tipo: 'mal',
        texto: e instanceof Error ? e.message : 'No se pudo actualizar el catálogo.',
      });
    } finally {
      this.actualizandoCatalogo.set(false);
    }
  }

  protected fechaHora(iso: string): string {
    return new Date(iso).toLocaleString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }

  /** "jue 10/12, sáb 2/1" si el tema ya está elegido para otros días; "" si no. */
  protected repetido(e: Eleccion): string {
    return otrasFechas(e, this.fecha(), this.guardados()).map(fechaCorta).join(', ');
  }

  protected nivel(par: number | null) {
    return par ? NIVELES[par - 1] : null;
  }

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  private mostrarDia(fecha: string): void {
    this.player.detener();
    this.sonando.set(null);
    this.aviso.set(null);
    this.fecha.set(fecha);
    this.seleccion.set(eleccionesDelDia(fecha, this.guardados()));
  }

  private async recargarGuardados(): Promise<void> {
    const desde = sumarDias(this.hoy, -DIAS_HISTORIAL);
    this.guardados.set(await this.repo.listar(desde, this.maximo));
  }

  /** Año de lanzamiento según Deezer (puede ser el de una reedición: se puede revisar). */
  private async completarAnio(id: number): Promise<void> {
    try {
      const { fechaLanzamiento } = await this.musica.detalleTema(id);
      const anio =
        fechaLanzamiento && !fechaLanzamiento.startsWith('0000')
          ? Number(fechaLanzamiento.slice(0, 4))
          : null;
      // Si mientras tanto el admin lo cargó a mano (o sacó el tema), queda lo suyo.
      if (!this.aniosPendientes.has(id)) return;
      this.seleccion.update((lista) =>
        lista.map((e) => (e.deezerTrackId === id ? { ...e, anio } : e)),
      );
    } catch {
      // Sin año no pasa nada: la ficha muestra "—".
    } finally {
      this.aniosPendientes.delete(id);
    }
  }
}
