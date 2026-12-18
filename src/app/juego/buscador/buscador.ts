import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { Tema } from '../../core/catalogo/catalogo-musical';
import { Opcion, buscarSugerencias } from './sugerencias';

/** Resultados que se muestran por tanda (al scrollear se suman más, sin tope). */
const TANDA = 10;

/** Input con autocompletado para elegir un tema del catálogo. */
@Component({
  selector: 'app-buscador',
  templateUrl: './buscador.html',
  styleUrl: './buscador.css',
})
export class Buscador {
  readonly opciones = input.required<readonly Opcion[]>();
  /** Claves de temas que no se sugieren (los ya probados). */
  readonly excluidas = input<ReadonlySet<string>>(new Set());
  readonly placeholder = input('Escribí el tema o la banda de rock nacional…');
  /** Si los temas todavía están llegando (o no se pudieron traer). */
  readonly estado = input<'listo' | 'cargando' | 'fallo'>('listo');
  readonly elegido = output<Tema>();
  /** Tocó "Reintentar" después de que fallara la carga de los temas. */
  readonly reintentar = output<void>();

  protected readonly consulta = signal('');
  protected readonly resaltado = signal(0);
  /** Cuántas sugerencias se ven (crece de a 10 con el scroll, hasta mostrar todas). */
  private readonly visibles = signal(TANDA);
  private readonly lista = viewChild<ElementRef<HTMLUListElement>>('listaSugerencias');
  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  private readonly coincidencias = computed(() =>
    buscarSugerencias(this.opciones(), this.consulta(), this.excluidas()),
  );
  protected readonly sugerencias = computed(() => this.coincidencias().slice(0, this.visibles()));
  protected readonly mostrarLista = computed(() => this.consulta().trim().length >= 2);

  protected onInput(valor: string): void {
    this.consulta.set(valor);
    this.resaltado.set(0);
    this.visibles.set(TANDA);
    this.lista()?.nativeElement.scrollTo({ top: 0 });
  }

  protected onTecla(ev: KeyboardEvent): void {
    const lista = this.sugerencias();
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      this.resaltado.update((i) => Math.min(i + 1, lista.length - 1));
      this.mostrarResaltado();
      if (this.resaltado() >= lista.length - 2) this.cargarMas();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      this.resaltado.update((i) => Math.max(i - 1, 0));
      this.mostrarResaltado();
    } else if (ev.key === 'Enter' && lista.length) {
      ev.preventDefault();
      this.elegir(lista[this.resaltado()] ?? lista[0]);
    } else if (ev.key === 'Escape') {
      this.consulta.set('');
    }
  }

  /** Muestra 10 más cuando el scroll llega abajo. */
  protected onScrollLista(ev: Event): void {
    const el = ev.target as HTMLElement;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) this.cargarMas();
  }

  protected elegir(tema: Tema): void {
    this.elegido.emit(tema);
    this.consulta.set('');
    // Si se eligió antes de que la vista se actualizara, [value] sigue en '' para Angular
    // y no borraría el texto: lo limpiamos a mano.
    this.campo().nativeElement.value = '';
  }

  private cargarMas(): void {
    if (this.visibles() < this.coincidencias().length) {
      this.visibles.update((v) => v + TANDA);
    }
  }

  private mostrarResaltado(): void {
    requestAnimationFrame(() =>
      this.lista()?.nativeElement.querySelector('.resaltado')?.scrollIntoView({ block: 'nearest' }),
    );
  }
}
