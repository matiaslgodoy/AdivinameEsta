import { TestBed } from '@angular/core/testing';
import { hoyAR, sumarDias } from '../../core/util/fechas';
import { DICCIONARIO, Diccionario } from '../../palabrita/diccionario/diccionario';
import { AGENDA_PALABRAS, AgendaPalabras, PalabraGuardada } from '../../palabrita/palabra-del-dia';
import { PalabraDelDiaAdmin } from './palabra-del-dia-admin';

const hoy = hoyAR();
const manana = sumarDias(hoy, 1);

async function armar(guardadas: PalabraGuardada[], palabrasQueExisten = ['MATES', 'AGENTE']) {
  const repo = {
    listar: vi.fn(async () => [...guardadas]),
    guardar: vi.fn(async (fecha: string, palabra: string | null) => {
      guardadas = guardadas.filter((g) => g.fecha !== fecha);
      if (palabra) guardadas.push({ fecha, palabra });
    }),
  } satisfies AgendaPalabras;
  const diccionario = {
    cargar: async () => undefined,
    existe: async (p: string) => palabrasQueExisten.includes(p),
  } satisfies Diccionario;
  TestBed.configureTestingModule({
    imports: [PalabraDelDiaAdmin],
    providers: [
      { provide: AGENDA_PALABRAS, useValue: repo },
      { provide: DICCIONARIO, useValue: diccionario },
    ],
  });
  const fixture = TestBed.createComponent(PalabraDelDiaAdmin);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector<HTMLInputElement>('input.palabra')!;
  const escribir = async (texto: string) => {
    input.value = texto;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const boton = () => el.querySelector<HTMLButtonElement>('button[type=submit]')!;
  return { repo, fixture, el, input, escribir, boton };
}

describe('PalabraDelDiaAdmin', () => {
  it('arranca en mañana con la palabra guardada y la agenda marcada', async () => {
    const { el, input } = await armar([{ fecha: manana, palabra: 'MATES' }]);
    expect(input.value).toBe('MATES');
    const dias = [...el.querySelectorAll('.dia')].map((d) => d.textContent);
    expect(dias[0]).toContain('hoy');
    expect(dias[0]).toContain('sin palabra');
    expect(dias[1]).toContain('MATES');
  });

  it('normaliza y guarda con la RPC', async () => {
    const { repo, escribir, boton, el } = await armar([]);
    await escribir('agénte');
    expect(el.textContent).toContain('Se guarda como AGENTE');
    expect(boton().textContent).toContain('Guardar');
    boton().click();
    await vi.waitFor(() => expect(repo.guardar).toHaveBeenCalledWith(manana, 'AGENTE'));
    await vi.waitFor(() => expect(el.textContent).toContain('es AGENTE'));
  });

  it('no deja guardar si no tiene 5 o 6 letras', async () => {
    const { escribir, boton, el } = await armar([]);
    await escribir('casa');
    expect(el.textContent).toContain('tiene 4');
    expect(boton().disabled).toBe(true);
  });

  it('avisa si no está en el diccionario o si ya se usó, y deja "Usar igual"', async () => {
    const { escribir, boton, el, repo } = await armar([{ fecha: hoy, palabra: 'BIRRA' }]);
    await escribir('birra');
    await vi.waitFor(() => expect(el.textContent).toContain('no está en el diccionario'));
    expect(el.textContent).toContain('Ya se usó');
    expect(boton().textContent).toContain('Usar igual');
    expect(boton().disabled).toBe(false);
    boton().click();
    await vi.waitFor(() => expect(repo.guardar).toHaveBeenCalledWith(manana, 'BIRRA'));
  });

  it('saca la palabra de un día', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { el, repo, fixture } = await armar([{ fecha: manana, palabra: 'MATES' }]);
    const sacar = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Sacar'))!;
    sacar.click();
    await vi.waitFor(() => expect(repo.guardar).toHaveBeenCalledWith(manana, null));
    await fixture.whenStable();
    expect(el.querySelector<HTMLInputElement>('input.palabra')!.value).toBe('');
  });
});
