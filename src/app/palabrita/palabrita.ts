import { Component, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuUsuario } from '../core/auth/menu-usuario';
import { Mate } from '../core/marca/mate';
import { PalabritaStore } from './palabrita.store';
import { PROGRESO_PALABRITA } from './progreso-palabrita';
import { ReglasDialogo } from './reglas-dialogo/reglas-dialogo';
import { textoParaCompartir } from './reglas';
import { Tablero } from './tablero/tablero';
import { Teclado } from './teclado/teclado';

/** Página de Palabrita: la palabra del día en 6 intentos. */
@Component({
  selector: 'app-palabrita',
  imports: [RouterLink, Mate, MenuUsuario, Tablero, Teclado, ReglasDialogo],
  providers: [PalabritaStore],
  templateUrl: './palabrita.html',
  styleUrl: './palabrita.css',
  host: { '(document:keydown)': 'alTeclear($event)' },
})
export class Palabrita {
  protected readonly juego = inject(PalabritaStore);
  private readonly progreso = inject(PROGRESO_PALABRITA);
  private readonly reglas = viewChild.required(ReglasDialogo);

  /** Si perdió: ¿ya pidió ver la respuesta? */
  protected readonly respuestaVisible = signal(false);
  protected readonly copiado = signal(false);

  constructor() {
    void this.juego.iniciar();
    afterNextRender(() => {
      if (!this.progreso.reglasOcultas()) this.abrirReglas();
    });
  }

  protected abrirReglas(): void {
    this.reglas().abrir(this.progreso.reglasOcultas());
  }

  protected reglasCerradas(noVolverAVer: boolean): void {
    this.progreso.ocultarReglas(noVolverAVer);
  }

  /** El teclado físico: letras, Enter, borrar y flechas (salvo con un diálogo abierto o un atajo). */
  protected alTeclear(ev: KeyboardEvent): void {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing) return;
    if (document.querySelector('dialog[open]')) return;
    const destino = ev.target as HTMLElement | null;
    if (destino?.closest('input, textarea, [contenteditable="true"]')) return;
    // Enter sobre un botón enfocado (una tecla de la pantalla) no tiene que volver a clickearlo;
    // las flechas mueven el casillero elegido, no la página.
    if (['Enter', 'Backspace', 'ArrowLeft', 'ArrowRight'].includes(ev.key)) ev.preventDefault();
    this.juego.tecla(ev.key);
  }

  protected async copiar(): Promise<void> {
    const texto = textoParaCompartir(this.juego.evaluados(), this.juego.estado() === 'gano', this.juego.fecha());
    try {
      await navigator.clipboard.writeText(texto);
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      /* sin permiso para el portapapeles: no pasa nada */
    }
  }
}
