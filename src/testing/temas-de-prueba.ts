import { Tema } from '../app/core/catalogo/catalogo-musical';

/** Tema armado a mano para los tests. */
export function temaDePrueba(id: number, titulo: string, artista: string, artistaId = 1): Tema {
  return {
    id,
    titulo,
    artista: { id: artistaId, nombre: artista },
    album: { titulo: 'Disco', tapa: '', tapaGrande: '' },
    link: '',
    preview: `https://audio/${id}.mp3`,
    popularidad: 1000 - id,
  };
}
