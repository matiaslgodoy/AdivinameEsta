// Proxy de `ng serve`: Deezer y YouTube no se pueden llamar directo desde el navegador
// (Deezer no tiene CORS; a YouTube le agregamos acá la clave para no meterla en el código).
// La clave de YouTube va en `.env` (no se sube al repo): YOUTUBE_API_KEY=...
try {
  process.loadEnvFile();
} catch {
  /* sin .env: el juego anda igual, pero sin reproducciones de YouTube */
}

const claveYoutube = process.env.YOUTUBE_API_KEY ?? '';
if (!claveYoutube) {
  console.warn('[proxy] Falta YOUTUBE_API_KEY en .env: no se van a mostrar reproducciones.');
}

export default {
  '/deezer': {
    target: 'https://api.deezer.com',
    secure: true,
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/deezer/, ''),
  },
  '/youtube': {
    target: 'https://www.googleapis.com',
    secure: true,
    changeOrigin: true,
    rewrite: (path) => {
      const url = new URL(path, 'http://local');
      url.pathname = url.pathname.replace(/^\/youtube/, '/youtube/v3');
      url.searchParams.set('key', claveYoutube);
      return url.pathname + url.search;
    },
  },
};
