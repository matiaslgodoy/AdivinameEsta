import { normalizar, normalizarTitulo } from '../util/normalize';
import { YoutubeVideo } from './youtube-tipos';

/**
 * Entre los resultados de la búsqueda, el video más visto que sea de verdad el tema:
 * el título del video tiene que contener el del tema y nombrar a la banda (en el título
 * o en el canal, ej. "SodaStereoVEVO"). Así no cuenta covers ni temas parecidos.
 */
export function elegirVideo(
  videos: readonly YoutubeVideo[],
  titulo: string,
  artista: string,
): YoutubeVideo | null {
  const tema = ` ${normalizarTitulo(titulo)} `;
  const banda = juntar(artista);
  const candidatos = videos.filter((v) => {
    const titulo = ` ${normalizar(v.snippet.title)} `;
    return (
      tema.trim() !== '' &&
      titulo.includes(tema) &&
      juntar(`${v.snippet.title} ${v.snippet.channelTitle}`).includes(banda)
    );
  });
  return candidatos.reduce<YoutubeVideo | null>(
    (mejor, v) => (!mejor || vistas(v) > vistas(mejor) ? v : mejor),
    null,
  );
}

export function vistas(v: YoutubeVideo): number {
  return Number(v.statistics.viewCount) || 0;
}

/** Normalizado y sin espacios: "Soda Stereo" y "SodaStereoVEVO" se pueden comparar. */
function juntar(t: string): string {
  return normalizar(t).replace(/ /g, '');
}
