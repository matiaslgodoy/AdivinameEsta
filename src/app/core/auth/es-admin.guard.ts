import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { Sesion } from './sesion';

/**
 * Deja entrar a `/admin` solo a administradores (rol 'admin' en su perfil); al resto lo
 * manda a `/admin/ingresar`. Igual, lo que protege los datos son las reglas RLS de la base:
 * esto es solo para no mostrarle el backoffice a quien no puede usarlo.
 */
export const esAdmin: CanMatchFn = async () => {
  const sesion = inject(Sesion);
  const ingresar = inject(Router).createUrlTree(['/admin/ingresar']);
  try {
    await sesion.iniciar();
    if (!sesion.usuario()) return ingresar;
    return (await sesion.perfil())?.rol === 'admin' || ingresar;
  } catch {
    return ingresar;
  }
};
