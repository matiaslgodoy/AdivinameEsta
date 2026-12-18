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
});
