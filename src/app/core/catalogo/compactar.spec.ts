import { Catalogo, Tema } from './catalogo-musical';
import { compactar, expandir } from './compactar';

const codigo = 'dff6381f401bc2f4661e2edd77acb2fa';
const tapa = (lado: number) =>
  `https://cdn-images.dzcdn.net/images/cover/${codigo}/${lado}x${lado}-000000-80-0-0.jpg`;

const tema = (
  id: number,
  artista: { id: number; nombre: string },
  tapaChica = tapa(250),
): Tema => ({
  id,
  titulo: `Tema ${id}`,
  artista,
  album: {
    titulo: '3er Arco',
    tapa: tapaChica,
    tapaGrande: tapaChica.replace('250x250', '500x500'),
  },
  link: `https://www.deezer.com/track/${id}`,
  preview: 'https://cdnt-preview.dzcdn.net/algo.mp3?hdnea=exp=1',
  popularidad: 1000 + id,
});

const piojos = { id: 13135, nombre: 'Los Piojos' };
const catalogo: Catalogo = {
  artistas: [{ ...piojos, fans: 500_000 }],
  temas: [
    tema(1, piojos),
    tema(2, { id: 99, nombre: 'Invitado' }),
    tema(3, piojos, 'https://otra/tapa.jpg'),
  ],
};

describe('compactar / expandir', () => {
  it('ida y vuelta da el mismo catálogo, sin la URL del audio (vence)', () => {
    const vuelta = expandir(compactar(catalogo));
    expect(vuelta.artistas).toEqual(catalogo.artistas);
    expect(vuelta.temas).toEqual(catalogo.temas.map((t) => ({ ...t, preview: '' })));
  });

  it('guarda solo el código de la tapa y no repite el nombre de la banda', () => {
    const [fila] = compactar(catalogo).temas;
    expect(fila).toEqual([1, 'Tema 1', 13135, '3er Arco', codigo, 1001]);
  });

  it('si la banda no está en la lista, guarda su nombre', () => {
    expect(compactar(catalogo).temas[1][6]).toBe('Invitado');
  });

  it('las tapas con otro formato se guardan enteras', () => {
    expect(compactar(catalogo).temas[2][4]).toBe('https://otra/tapa.jpg');
  });
});
