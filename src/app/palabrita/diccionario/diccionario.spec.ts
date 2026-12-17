import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ARCHIVOS_DICCIONARIO } from './archivos';
import { DICCIONARIO, estaEnLista } from './diccionario';
import { normalizarPalabra } from './normalizar';

const LISTA_5 = ['ABACO', 'AGUAS', 'MATES', 'NIÑOS', 'ZORRO'].join('');

describe('normalizarPalabra', () => {
  it('mayúsculas, sin tildes ni diéresis, con Ñ', () => {
    expect(normalizarPalabra(' árbol ')).toBe('ARBOL');
    expect(normalizarPalabra('pingüino')).toBe('PINGUINO');
    expect(normalizarPalabra('Niño')).toBe('NIÑO');
  });
});

describe('estaEnLista (búsqueda binaria sobre la lista pegada)', () => {
  it('encuentra la primera, la última y las del medio', () => {
    for (const palabra of ['ABACO', 'AGUAS', 'MATES', 'NIÑOS', 'ZORRO']) {
      expect(estaEnLista(LISTA_5, palabra)).toBe(true);
    }
  });

  it('no encuentra las que faltan, ni pedazos que cruzan dos palabras', () => {
    expect(estaEnLista(LISTA_5, 'AAAAA')).toBe(false);
    expect(estaEnLista(LISTA_5, 'ZZZZZ')).toBe(false);
    expect(estaEnLista(LISTA_5, 'COAGU')).toBe(false); // "abaCO" + "AGUas"
  });

  it('con otro largo o la lista vacía, no', () => {
    expect(estaEnLista(LISTA_5, 'MATE')).toBe(false);
    expect(estaEnLista('', 'MATES')).toBe(false);
  });
});

describe('DiccionarioEnArchivos', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('baja la lista una sola vez y espera si todavía no llegó', async () => {
    const diccionario = TestBed.inject(DICCIONARIO);
    void diccionario.cargar(5);
    const consultas = [diccionario.existe('mates'), diccionario.existe('Niños'), diccionario.existe('perro')];
    http.expectOne(ARCHIVOS_DICCIONARIO[5]).flush(LISTA_5);
    expect(await Promise.all(consultas)).toEqual([true, true, false]);
  });

  it('si la lista no baja, acepta la palabra y reintenta la próxima vez', async () => {
    const diccionario = TestBed.inject(DICCIONARIO);
    const primera = diccionario.existe('perro');
    http.expectOne(ARCHIVOS_DICCIONARIO[5]).error(new ProgressEvent('error'));
    expect(await primera).toBe(true);

    const segunda = diccionario.existe('perro');
    http.expectOne(ARCHIVOS_DICCIONARIO[5]).flush(LISTA_5);
    expect(await segunda).toBe(false);
  });

  it('un largo sin lista no pide nada y dice que no', async () => {
    expect(await TestBed.inject(DICCIONARIO).existe('casa')).toBe(false);
  });
});
