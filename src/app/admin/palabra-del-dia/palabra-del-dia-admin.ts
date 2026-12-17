import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { fechaCorta, fechaLarga, hoyAR, sumarDias } from '../../core/util/fechas';
import { DICCIONARIO } from '../../palabrita/diccionario/diccionario';
import { AGENDA_PALABRAS, PalabraGuardada } from '../../palabrita/palabra-del-dia';
import { AgendaDias, DiaDeAgenda } from '../agenda-dias/agenda-dias';
import { LARGO_MAXIMO, LARGO_MINIMO, otrosDias, revisarPalabra } from './revisar-palabra';

/** Días que se ven en la agenda (desde hoy). */
const DIAS_AGENDA = 14;
/** Se miran todas las palabras usadas (una por día: son pocas filas) para no repetir. */
const DIAS_HISTORIAL = 3650;
const DIAS_FUTURO = 365;

/** Backoffice de Palabrita: el admin carga la palabra de cada día. */
@Component({
  selector: 'app-palabra-del-dia-admin',
  imports: [AgendaDias],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './palabra-del-dia-admin.html',
  styleUrl: './palabra-del-dia-admin.css',
})
export class PalabraDelDiaAdmin {
  private readonly repo = inject(AGENDA_PALABRAS);
  private readonly diccionario = inject(DICCIONARIO);

  protected readonly LARGO_MINIMO = LARGO_MINIMO;
  protected readonly LARGO_MAXIMO = LARGO_MAXIMO;
  protected readonly fechaLarga = fechaLarga;

  protected readonly hoy = hoyAR();
  protected readonly maximo = sumarDias(this.hoy, DIAS_FUTURO);
  protected readonly fecha = signal(sumarDias(this.hoy, 1));
  private readonly guardadas = signal<PalabraGuardada[]>([]);
  /** Lo que escribió el admin, tal cual. */
  protected readonly texto = signal('');

  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly error = signal('');
  protected readonly guardando = signal(false);
  protected readonly aviso = signal<{ tipo: 'ok' | 'mal'; texto: string } | null>(null);

  protected readonly agenda = computed(() =>
    Array.from({ length: DIAS_AGENDA }, (_, i): DiaDeAgenda => {
      const fecha = sumarDias(this.hoy, i);
      const palabra = this.palabraDe(fecha);
      return { fecha, detalle: palabra ?? 'sin palabra', completo: !!palabra };
    }),
  );

  /** La palabra guardada para el día elegido, o null. */
  protected readonly guardada = computed(() => this.palabraDe(this.fecha()));
  protected readonly revisada = computed(() => revisarPalabra(this.texto()));
  protected readonly palabra = computed(() => this.revisada().palabra);
  protected readonly cambios = computed(() => this.palabra() !== (this.guardada() ?? ''));

  /** Solo se busca en el diccionario si la palabra tiene la forma correcta. */
  private readonly existe = resource({
    params: () => (this.palabra() && !this.revisada().error ? this.palabra() : undefined),
    loader: ({ params }) => this.diccionario.existe(params),
  });
  protected readonly revisando = computed(() => this.existe.isLoading());

  /** Cosas raras que no impiden guardar, pero conviene mirar ("Usar igual"). */
  protected readonly advertencias = computed(() => {
    const lista: string[] = [];
    if (!this.palabra() || this.revisada().error) return lista;
    if (this.existe.hasValue() && !this.existe.value()) {
      lista.push(
        `${this.palabra()} no está en el diccionario: los jugadores no la podrían escribir hasta adivinarla.`,
      );
    }
    const dias = otrosDias(this.palabra(), this.fecha(), this.guardadas());
    if (dias.length) {
      lista.push(`Ya se usó (o se va a usar) el ${dias.map(fechaCorta).join(', ')}.`);
    }
    return lista;
  });

  protected readonly puedeGuardar = computed(
    () =>
      this.cambios() &&
      !!this.palabra() &&
      !this.revisada().error &&
      !this.revisando() &&
      !this.guardando(),
  );

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.estado.set('cargando');
    try {
      await this.recargar();
      this.mostrarDia(this.fecha());
      this.estado.set('listo');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudieron cargar las palabras.');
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

  protected escribir(texto: string): void {
    this.texto.set(texto);
    this.aviso.set(null);
  }

  protected descartar(): void {
    this.mostrarDia(this.fecha());
  }

  protected async enviar(ev: Event): Promise<void> {
    ev.preventDefault();
    await this.guardar();
  }

  protected async guardar(): Promise<void> {
    if (!this.puedeGuardar()) return;
    await this.guardarPalabra(this.palabra());
  }

  /** Deja el día sin palabra: ese día el juego dice "Hoy no hay palabra". */
  protected async sacar(): Promise<void> {
    const guardada = this.guardada();
    if (!guardada || this.guardando()) return;
    const deHoy = this.fecha() === this.hoy ? ' Hoy ya se está jugando: se queda sin palabra.' : '';
    if (!confirm(`¿Sacás ${guardada} del ${fechaLarga(this.fecha())}?${deHoy}`)) return;
    await this.guardarPalabra(null);
  }

  private async guardarPalabra(palabra: string | null): Promise<void> {
    const fecha = this.fecha();
    const anterior = this.guardada();
    if (
      palabra &&
      anterior &&
      fecha === this.hoy &&
      !confirm(`Hoy ya se está jugando con ${anterior}. ¿La cambiás igual por ${palabra}?`)
    ) {
      return;
    }
    this.guardando.set(true);
    this.aviso.set(null);
    try {
      await this.repo.guardar(fecha, palabra);
      await this.recargar();
      this.texto.set(palabra ?? '');
      this.aviso.set({
        tipo: 'ok',
        texto: palabra
          ? `¡Listo! La palabra del ${fechaLarga(fecha)} es ${palabra}.`
          : `Listo: el ${fechaLarga(fecha)} quedó sin palabra.`,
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

  protected valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  private mostrarDia(fecha: string): void {
    this.aviso.set(null);
    this.fecha.set(fecha);
    this.texto.set(this.palabraDe(fecha) ?? '');
  }

  private palabraDe(fecha: string): string | null {
    return this.guardadas().find((g) => g.fecha === fecha)?.palabra ?? null;
  }

  private async recargar(): Promise<void> {
    this.guardadas.set(await this.repo.listar(sumarDias(this.hoy, -DIAS_HISTORIAL), this.maximo));
  }
}
