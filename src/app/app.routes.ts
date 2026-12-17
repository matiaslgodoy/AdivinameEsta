import { Routes } from '@angular/router';
import { esAdmin } from './core/auth/es-admin.guard';
import { Inicio } from './inicio/inicio';
import { RUTA_ROCK_NACIONAL } from './inicio/juegos';
import { MODO_JUEGO } from './juego/modos/modo-juego';
import { ModoDiario } from './juego/modos/modo-diario';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'AdivinameEsta · Juegos para adivinar',
    // La portada va en el bundle inicial; los juegos se bajan después (data.precargar).
    component: Inicio,
  },
  {
    path: RUTA_ROCK_NACIONAL,
    title: 'Rock nacional · AdivinameEsta',
    loadComponent: () => import('./juego/juego').then((m) => m.Juego),
    data: { precargar: true },
    providers: [{ provide: MODO_JUEGO, useClass: ModoDiario }],
  },
  {
    path: 'perfil',
    title: 'Tu perfil · AdivinameEsta',
    loadComponent: () => import('./perfil/perfil').then((m) => m.Perfil),
  },
  {
    // Va antes que 'admin' para que no lo frene el guard.
    path: 'admin/ingresar',
    title: 'Ingresar al backoffice · AdivinameEsta',
    loadComponent: () => import('./admin/ingresar/ingresar').then((m) => m.IngresarAdmin),
  },
  {
    path: 'admin',
    title: 'Backoffice · AdivinameEsta',
    canMatch: [esAdmin],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
