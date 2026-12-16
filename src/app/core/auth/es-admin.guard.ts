import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { Sesion } from './sesion';

/**
 * Deja entrar a `/admin` solo a administradores (rol 'admin' en su perfil).
 * Igual, lo que protege los datos son las reglas RLS de la base: esto es solo para no
 * mostrarle el backoffice a quien no puede usarlo.
 */
export const esAdmin: CanMatchFn = async () => {
  const sesion = inject(Sesion);
  try {
    await sesion.iniciar();
    if (!sesion.usuario()) return false;
    return (await sesion.perfil())?.rol === 'admin';
  } catch {
    return false;
  }
};
