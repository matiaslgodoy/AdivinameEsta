import { CanMatchFn } from '@angular/router';

/**
 * Deja entrar a `/admin` solo a administradores.
 * Todavía no hay login: hasta sumar Supabase Auth no entra nadie.
 */
export const esAdmin: CanMatchFn = () => false;
