/** Fechas como texto `AAAA-MM-DD`, que es como las guarda la base (tipo `date`). */

const ZONA_AR = 'America/Argentina/Buenos_Aires';

/** El día de hoy en Argentina (el día cambia a medianoche de Buenos Aires, no de UTC). */
export function hoyAR(ahora = new Date()): string {
  // en-CA formatea justo como AAAA-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_AR }).format(ahora);
}

/** Suma (o resta) días a una fecha `AAAA-MM-DD`. */
export function sumarDias(fecha: string, dias: number): string {
  const d = aFecha(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-17" → "jue 17/12". */
export function fechaCorta(fecha: string): string {
  const dia = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })
    .format(aFecha(fecha))
    .replace('.', '');
  return `${dia} ${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;
}

/** "2026-12-17" → "jueves 17 de diciembre". */
export function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(aFecha(fecha));
}

/** Mediodía UTC: así ningún huso horario corre la fecha al día anterior o siguiente. */
function aFecha(fecha: string): Date {
  return new Date(`${fecha}T12:00:00Z`);
}
