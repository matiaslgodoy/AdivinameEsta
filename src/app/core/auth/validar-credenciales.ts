/** algo@algo.dominio, sin espacios. */
const FORMATO_MAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;

/** Validaciones del ingreso del admin (los jugadores entran con Google). */
export function errorDeMail(mail: string): string | null {
  const limpio = mail.trim();
  if (!limpio) return 'Escribí tu mail.';
  if (!FORMATO_MAIL.test(limpio)) {
    return 'Ese mail no tiene un formato válido (ej.: vos@ejemplo.com).';
  }
  return null;
}

export function errorDeContrasena(contrasena: string): string | null {
  return contrasena ? null : 'Escribí tu contraseña.';
}
