import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';

/**
 * Con el service worker, la app se abre al instante desde la caché y la versión nueva se
 * baja en segundo plano. Cuando está lista, este aviso ofrece recargar para usarla
 * (el progreso del día está guardado, así que recargar no hace perder nada).
 */
@Component({
  selector: 'app-aviso-version',
  template: `
    @if (hayNueva()) {
      <div
        role="status"
        class="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl border border-borde bg-fondo px-4 py-3 shadow-lg"
      >
        <span>Hay una versión nueva del juego.</span>
        <button class="primario" type="button" (click)="actualizar()">Actualizar</button>
      </div>
    }
  `,
})
export class AvisoVersion {
  private readonly sw = inject(SwUpdate);
  protected readonly hayNueva = signal(false);

  constructor() {
    if (!this.sw.isEnabled) return;

    this.sw.versionUpdates
      .pipe(takeUntilDestroyed())
      .subscribe((e) => e.type === 'VERSION_READY' && this.hayNueva.set(true));
    // Si la caché quedó rota (ej. faltan archivos de una versión vieja), recargar lo arregla.
    this.sw.unrecoverable.pipe(takeUntilDestroyed()).subscribe(() => location.reload());

    // Es un juego diario: muchos lo dejan abierto en una pestaña. Al volver, se fija si hay algo nuevo.
    const alVolver = () => {
      if (document.visibilityState === 'visible') void this.sw.checkForUpdate().catch(() => {});
    };
    document.addEventListener('visibilitychange', alVolver);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', alVolver));
  }

  protected actualizar(): void {
    location.reload();
  }
}
