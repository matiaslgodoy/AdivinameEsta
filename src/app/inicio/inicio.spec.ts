import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Inicio } from './inicio';
import { JUEGOS } from './juegos';

describe('Inicio', () => {
  it('muestra una tarjeta por juego que lleva a su ruta', async () => {
    TestBed.configureTestingModule({ imports: [Inicio], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Inicio);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const tarjetas = el.querySelectorAll<HTMLAnchorElement>('a.juego');
    expect(tarjetas.length).toBe(JUEGOS.length);
    expect(tarjetas[0].getAttribute('href')).toBe('/rock-nacional');
    expect(tarjetas[0].textContent).toContain('Rock nacional');
    expect(tarjetas[0].querySelector('app-pua svg')).not.toBeNull();
    expect(tarjetas[1].getAttribute('href')).toBe('/palabrita');
    expect(tarjetas[1].textContent).toContain('Palabrita');
    expect(tarjetas[1].querySelector('app-fichitas svg')).not.toBeNull();
  });
});
