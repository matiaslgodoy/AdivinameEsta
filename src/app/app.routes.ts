import { Routes } from '@angular/router';
import { esAdmin } from './core/auth/es-admin.guard';
import { Juego } from './juego/juego';
import { MODO_JUEGO } from './juego/modos/modo-juego';
import { ModoDiario } from './juego/modos/modo-diario';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'AdivinameEsta · Rock nacional',
    // Es la pantalla de entrada: va en el bundle inicial para no sumar una descarga más.
    component: Juego,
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
