import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withPreloading } from '@angular/router';
import { PrecargaMarcada } from './core/util/precarga-marcada';
import { routes } from './app.routes';
import { CATALOGO_MUSICAL } from './core/catalogo/catalogo-musical';
import { CATALOGO_PUBLICADO } from './core/catalogo/catalogo-publicado';
import { SupabaseCatalogoPublicado } from './core/catalogo/supabase-catalogo-publicado';
import { VIDEOS_TEMA } from './core/catalogo/videos-tema';
import { DeezerCatalogo } from './core/deezer/deezer-catalogo';
import { SupabaseTemasDelDia } from './core/temas-del-dia/supabase-temas-del-dia';
import { TEMAS_DEL_DIA } from './core/temas-del-dia/temas-del-dia';
import { YoutubeVideos } from './core/youtube/youtube-videos';
import { provideServiceWorker } from '@angular/service-worker';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(routes, withPreloading(PrecargaMarcada)),
    { provide: CATALOGO_MUSICAL, useExisting: DeezerCatalogo },
    { provide: CATALOGO_PUBLICADO, useExisting: SupabaseCatalogoPublicado },
    { provide: VIDEOS_TEMA, useExisting: YoutubeVideos },
    { provide: TEMAS_DEL_DIA, useExisting: SupabaseTemasDelDia },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
