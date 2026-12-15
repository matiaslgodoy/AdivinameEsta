import { elegirVideo } from './elegir-video';
import { YoutubeVideo } from './youtube-tipos';

const video = (
  id: string,
  title: string,
  channelTitle: string,
  viewCount: string,
): YoutubeVideo => ({
  id,
  snippet: { title, channelTitle },
  statistics: { viewCount },
});

describe('elegirVideo', () => {
  it('elige el más visto entre los que son el tema', () => {
    const videos = [
      video('a', 'Soda Stereo - De Música Ligera (En Vivo)', 'Soda Stereo', '1000'),
      video('b', 'De Música Ligera (Official Video)', 'SodaStereoVEVO', '5000000'),
      video('c', 'Soda Stereo - Grandes éxitos', 'Soda Stereo', '90000000'),
    ];
    expect(elegirVideo(videos, 'De Música Ligera', 'Soda Stereo')?.id).toBe('b');
  });

  it('descarta covers de otras bandas', () => {
    const videos = [video('x', 'De Música Ligera - cover acústico', 'Juan Guitarra', '9000000')];
    expect(elegirVideo(videos, 'De Música Ligera', 'Soda Stereo')).toBeNull();
  });

  it('no confunde títulos que solo comparten una parte', () => {
    const videos = [video('x', 'Los Redondos - Mariposa Pontiac', 'Los Redondos', '100')];
    expect(elegirVideo(videos, 'Pontiac', 'Los Redondos')?.id).toBe('x');
    expect(elegirVideo(videos, 'Mariposa', 'Los Redondos')?.id).toBe('x');
    expect(elegirVideo(videos, 'Posa', 'Los Redondos')).toBeNull();
  });

  it('ignora las marcas de versión del título de Deezer', () => {
    const videos = [video('x', 'Soda Stereo - Persiana Americana', 'Soda Stereo', '10')];
    expect(elegirVideo(videos, 'Persiana Americana (Remasterizado 2007)', 'Soda Stereo')?.id).toBe(
      'x',
    );
  });
});
