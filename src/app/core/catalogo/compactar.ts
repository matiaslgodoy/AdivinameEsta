import { Artista, Catalogo, Tema } from './catalogo-musical';

/**
 * Un tema guardado en poco espacio (para la base y para localStorage):
 * [id, título, id de la banda, disco, tapa, popularidad, nombre de la banda si no está en la lista].
 * Con ~2.700 temas pasa de ~1,8 MB a ~250 kB: el link y las tapas se rearman desde el id
 * y el código de la tapa, y la URL del audio no se guarda (vence; se pide fresca al jugar).
 */
export type TemaCompacto = [number, string, number, string, string, number, string?];

export interface CatalogoCompacto {
  artistas: Artista[];
  temas: TemaCompacto[];
}

const TAPA =
  /^https:\/\/cdn-images\.dzcdn\.net\/images\/cover\/([0-9a-f]{32})\/250x250-000000-80-0-0\.jpg$/;
const urlTapa = (codigo: string, lado: number) =>
  `https://cdn-images.dzcdn.net/images/cover/${codigo}/${lado}x${lado}-000000-80-0-0.jpg`;

export function compactar({ artistas, temas }: Catalogo): CatalogoCompacto {
  const conocidas = new Set(artistas.map((a) => a.id));
  return {
    artistas,
    temas: temas.map((t) => {
      // Si la tapa no tiene el formato de siempre, se guarda la URL entera.
      const tapa = TAPA.exec(t.album.tapa)?.[1] ?? t.album.tapa;
      const fila: TemaCompacto = [
        t.id,
        t.titulo,
        t.artista.id,
        t.album.titulo,
        tapa,
        t.popularidad,
      ];
      if (!conocidas.has(t.artista.id)) fila.push(t.artista.nombre);
      return fila;
    }),
  };
}

export function expandir({ artistas, temas }: CatalogoCompacto): Catalogo {
  const nombres = new Map(artistas.map((a) => [a.id, a.nombre]));
  return {
    artistas,
    temas: temas.map(([id, titulo, artistaId, disco, tapa, popularidad, nombre]): Tema => {
      const esCodigo = /^[0-9a-f]{32}$/.test(tapa);
      return {
        id,
        titulo,
        artista: { id: artistaId, nombre: nombre ?? nombres.get(artistaId) ?? '' },
        album: {
          titulo: disco,
          tapa: esCodigo ? urlTapa(tapa, 250) : tapa,
          tapaGrande: esCodigo ? urlTapa(tapa, 500) : tapa,
        },
        link: `https://www.deezer.com/track/${id}`,
        preview: '',
        popularidad,
      };
    }),
  };
}
