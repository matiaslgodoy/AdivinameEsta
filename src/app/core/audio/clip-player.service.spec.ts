import { TestBed } from '@angular/core/testing';
import { ClipPlayerService } from './clip-player.service';

/** <audio> de mentira: avisa que se puede reproducir apenas se carga. */
class AudioFalso extends EventTarget {
  preload = '';
  volume = 1;
  src = '';
  currentTime = 0;
  ended = false;
  load(): void {
    queueMicrotask(() => this.dispatchEvent(new Event('canplaythrough')));
  }
  pause(): void {}
  removeAttribute(): void {}
}

describe('ClipPlayerService', () => {
  beforeEach(() => vi.stubGlobal('Audio', AudioFalso));
  afterEach(() => vi.unstubAllGlobals());

  it('al cargar otro tema, la barra de progreso vuelve a 0', async () => {
    const player = TestBed.inject(ClipPlayerService);
    await player.cargar('https://audio/uno.mp3');
    player.posicion.set(4.2); // lo que había sonado del tema anterior
    await player.cargar('https://audio/dos.mp3');
    expect(player.posicion()).toBe(0);
  });

  /** Cuenta los <audio> que se crean (cada uno es una descarga). */
  function contarAudios(): AudioFalso[] {
    const creados: AudioFalso[] = [];
    vi.stubGlobal(
      'Audio',
      class extends AudioFalso {
        constructor() {
          super();
          creados.push(this);
        }
      },
    );
    return creados;
  }

  it('si el tema ya se estaba precargando, usa ese audio (no lo vuelve a bajar)', async () => {
    const creados = contarAudios();
    const player = TestBed.inject(ClipPlayerService);
    await player.cargar('https://audio/uno.mp3');
    player.precargar('https://audio/dos.mp3');
    expect(creados.map((a) => a.src)).toEqual(['https://audio/uno.mp3', 'https://audio/dos.mp3']);
    await player.cargar('https://audio/dos.mp3');
    expect(creados).toHaveLength(2);
  });

  it('si se carga otro tema, baja ese aunque haya uno precargado', async () => {
    const creados = contarAudios();
    const player = TestBed.inject(ClipPlayerService);
    player.precargar('https://audio/dos.mp3');
    await player.cargar('https://audio/tres.mp3');
    expect(creados.map((a) => a.src)).toEqual(['https://audio/dos.mp3', 'https://audio/tres.mp3']);
  });
});
