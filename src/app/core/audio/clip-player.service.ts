import { Injectable, signal } from '@angular/core';

/**
 * Reproduce los primeros N segundos de un preview con un <audio> común
 * (no necesita CORS). Corta con requestAnimationFrame, que da ~16 ms de precisión:
 * suficiente para fragmentos de 0,1 s.
 */
@Injectable({ providedIn: 'root' })
export class ClipPlayerService {
  private audio: HTMLAudioElement | null = null;
  private raf = 0;
  private resolver: (() => void) | null = null;
  /** Hasta qué segundo suena el fragmento actual. */
  private limite = 0;

  /** Segundos reproducidos del fragmento actual (para la barra de progreso). */
  readonly posicion = signal(0);
  readonly sonando = signal(false);

  cargar(url: string): Promise<void> {
    this.detener();
    this.posicion.set(0); // la barra del tema nuevo arranca vacía
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.8;
    audio.src = url;
    this.audio = audio;
    return new Promise((resolve, reject) => {
      const ok = () => {
        limpiar();
        resolve();
      };
      const mal = () => {
        limpiar();
        reject(new Error('No se pudo cargar el audio del preview'));
      };
      const timer = setTimeout(ok, 8000); // si tarda, probamos igual
      const limpiar = () => {
        clearTimeout(timer);
        audio.removeEventListener('canplaythrough', ok);
        audio.removeEventListener('error', mal);
      };
      audio.addEventListener('canplaythrough', ok, { once: true });
      audio.addEventListener('error', mal, { once: true });
      audio.load();
    });
  }

  /** Reproduce desde el segundo 0 hasta `segundos`. */
  async reproducir(segundos: number): Promise<void> {
    const audio = this.audio;
    if (!audio) return;
    this.detener(false);
    this.limite = segundos;
    audio.currentTime = 0;
    this.posicion.set(0);
    this.sonando.set(true);
    const terminado = new Promise<void>((r) => (this.resolver = r));
    await audio.play();
    const tick = () => {
      const t = audio.currentTime;
      this.posicion.set(Math.min(t, this.limite));
      if (t >= this.limite || audio.ended) {
        this.detener(false);
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    return terminado;
  }

  /**
   * Si está sonando, alarga el fragmento sin cortarlo ni volver a empezar.
   * Devuelve false si no estaba sonando.
   */
  extender(segundos: number): boolean {
    if (!this.sonando() || segundos <= this.limite) return false;
    this.limite = segundos;
    return true;
  }

  detener(soltar = true): void {
    cancelAnimationFrame(this.raf);
    this.audio?.pause();
    this.sonando.set(false);
    this.resolver?.();
    this.resolver = null;
    if (soltar && this.audio) {
      this.audio.removeAttribute('src');
      this.audio = null;
    }
  }
}
