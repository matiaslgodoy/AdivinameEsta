import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { CATALOGO_MUSICAL } from './core/catalogo/catalogo-musical';
import { VIDEOS_TEMA } from './core/catalogo/videos-tema';
import { DeezerCatalogo } from './core/deezer/deezer-catalogo';
import { YoutubeVideos } from './core/youtube/youtube-videos';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(routes),
    { provide: CATALOGO_MUSICAL, useExisting: DeezerCatalogo },
    { provide: VIDEOS_TEMA, useExisting: YoutubeVideos },
  ],
};
