import { TestBed } from '@angular/core/testing';
import { CLAVE_TEMA, TemaService } from './tema.service';

describe('TemaService', () => {
  beforeEach(() => localStorage.removeItem(CLAVE_TEMA));

  it('respeta el tema guardado y lo aplica en <html>', () => {
    localStorage.setItem(CLAVE_TEMA, 'claro');
    const servicio = TestBed.inject(TemaService);
    TestBed.tick();
    expect(servicio.tema()).toBe('claro');
    expect(document.documentElement.dataset['tema']).toBe('claro');
  });

  it('alterna entre oscuro y claro y lo recuerda', () => {
    localStorage.setItem(CLAVE_TEMA, 'oscuro');
    const servicio = TestBed.inject(TemaService);
    servicio.alternar();
    TestBed.tick();
    expect(servicio.tema()).toBe('claro');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('claro');
    servicio.alternar();
    TestBed.tick();
    expect(document.documentElement.dataset['tema']).toBe('oscuro');
  });
});
