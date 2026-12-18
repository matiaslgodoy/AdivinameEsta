import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CATALOGO_MUSICAL } from '../core/catalogo/catalogo-musical';
import { CATALOGO_PUBLICADO } from '../core/catalogo/catalogo-publicado';
import { VIDEOS_TEMA } from '../core/catalogo/videos-tema';
import { MODO_JUEGO } from './modos/modo-juego';
import { Juego } from './juego';

describe('Juego', () => {
  it('muestra las reglas en un diálogo', async () => {
    TestBed.configureTestingModule({
      imports: [Juego],
      providers: [
        provideRouter([]),
        { provide: MODO_JUEGO, useValue: {} },
        { provide: CATALOGO_MUSICAL, useValue: {} },
        { provide: CATALOGO_PUBLICADO, useValue: { leer: async () => null } },
        { provide: VIDEOS_TEMA, useValue: {} },
      ],
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(Juego);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Adivin');
    expect(el.querySelector('.cuenta button')?.getAttribute('aria-label')).toBe('¿Cómo se juega?');
    expect(el.querySelector('dialog .primario')?.textContent).toContain('¡Arrancar!');
  });
});
