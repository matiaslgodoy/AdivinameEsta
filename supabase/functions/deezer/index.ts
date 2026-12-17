// Proxy de la API pública de Deezer para el juego publicado.
//
// Por qué existe: Deezer no tiene CORS (el navegador no la puede llamar directo) y su cuota
// es de ~50 consultas cada 5 s POR IP. Como todos los jugadores pasan por acá (misma IP),
// la función cachea las respuestas para que la cantidad de consultas a Deezer no crezca
// con la cantidad de jugadores:
//   - /track/{id}: 5 min (la URL del audio vence a los ~15 min de generada). En el modo diario
//     todos piden los mismos 3 temas: son ~3 consultas cada 5 min juegue quien juegue.
//   - /artist/{id}/top y /search/artist: horas (solo los usa el admin al armar el catálogo).
// Si Deezer corta por cuota, se devuelve la última respuesta guardada mientras sirva.
//
// Solo deja pasar esas rutas (no es un proxy abierto) y solo GET. Nunca toca el audio:
// devuelve metadatos y la URL del fragmento, que el navegador baja directo de Deezer.
//
// La caché vive en memoria de cada instancia: si Supabase la recicla, arranca vacía
// (y vuelve a llenarse con las primeras consultas).

const DEEZER = 'https://api.deezer.com';
const MINUTO = 60_000;
const HORA = 60 * MINUTO;

interface Ruta {
  patron: RegExp;
  /** Cuánto se sirve de la caché sin volver a preguntar. */
  frescura: number;
  /** Hasta cuándo sirve como respaldo si Deezer falla (además de la frescura). */
  respaldo: number;
}

const RUTAS: Ruta[] = [
  { patron: /^\/track\/\d{1,15}$/, frescura: 5 * MINUTO, respaldo: 10 * MINUTO },
  { patron: /^\/artist\/\d{1,15}\/top$/, frescura: 6 * HORA, respaldo: 24 * HORA },
  { patron: /^\/search\/artist$/, frescura: 24 * HORA, respaldo: 24 * HORA },
];

/** Parámetros que se reenvían (el resto se ignora). */
const PARAMETROS: Record<string, RegExp> = {
  q: /^.{1,100}$/su,
  limit: /^\d{1,3}$/,
  index: /^\d{1,5}$/,
};

/** Como el cliente: 40 por ventana de 5 s, por debajo de las ~50 que permite Deezer. */
const MAX_POR_VENTANA = 40;
const VENTANA_MS = 5_000;
const MAX_ENTRADAS = 2_000;

interface Entrada {
  cuerpo: string;
  /** Hasta cuándo se sirve sin preguntar. */
  fresca: number;
  /** Hasta cuándo sirve si Deezer falla. */
  vence: number;
}

const cache = new Map<string, Entrada>();
const enCurso = new Map<string, Promise<Entrada | { error: string }>>();
const marcas: number[] = [];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, x-client-info, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'GET') return error(405, 'Solo GET.');

  const url = new URL(req.url);
  // Llega como /deezer/track/123 (o /functions/v1/deezer/… según el entorno).
  const desde = url.pathname.indexOf('/deezer');
  const ruta = desde >= 0 ? url.pathname.slice(desde + '/deezer'.length) : url.pathname;
  const regla = RUTAS.find((r) => r.patron.test(ruta));
  if (!regla) return error(404, 'Ruta no permitida.');

  const params = new URLSearchParams();
  for (const [nombre, valido] of Object.entries(PARAMETROS)) {
    const valor = url.searchParams.get(nombre);
    if (valor === null) continue;
    if (!valido.test(valor)) return error(400, `Parámetro inválido: ${nombre}.`);
    params.set(nombre, valor);
  }
  params.sort();
  const clave = `${ruta}?${params}`;

  const ahora = Date.now();
  const guardada = cache.get(clave);
  if (guardada && guardada.fresca > ahora) return responder(guardada, 'HIT');

  // Si diez jugadores piden lo mismo a la vez, se consulta a Deezer una sola vez.
  let pedido = enCurso.get(clave);
  if (!pedido) {
    pedido = consultar(clave, regla).finally(() => enCurso.delete(clave));
    enCurso.set(clave, pedido);
  }
  const resultado = await pedido;

  if ('cuerpo' in resultado) return responder(resultado, 'MISS');
  // Deezer falló (cuota, caída…): mejor algo guardado que un error.
  if (guardada && guardada.vence > Date.now()) return responder(guardada, 'STALE');
  return new Response(resultado.error, { status: 200, headers: encabezados(0, 'ERROR') });
});

/** Consulta a Deezer respetando la cuota. Guarda solo las respuestas sin error. */
async function consultar(clave: string, regla: Ruta): Promise<Entrada | { error: string }> {
  if (!(await turno())) return { error: errorDeezer(4, 'Quota limit exceeded (proxy)') };
  let cuerpo: string;
  try {
    const respuesta = await fetch(`${DEEZER}${clave}`, {
      signal: AbortSignal.timeout(8_000),
    });
    cuerpo = await respuesta.text();
    if (!respuesta.ok) return { error: errorDeezer(respuesta.status, 'Deezer no respondió bien') };
  } catch {
    return { error: errorDeezer(503, 'No se pudo consultar a Deezer') };
  }

  let datos: { error?: unknown; preview?: string };
  try {
    datos = JSON.parse(cuerpo);
  } catch {
    return { error: errorDeezer(502, 'Deezer devolvió algo inesperado') };
  }
  if (datos.error) return { error: cuerpo };

  const ahora = Date.now();
  let fresca = ahora + regla.frescura;
  let vence = fresca + regla.respaldo;
  // La URL del audio trae su vencimiento (…hdnea=exp=1797525301~…): no servirla vencida.
  const exp = Number(/[?&~=]exp=(\d+)/.exec(datos.preview ?? '')?.[1]);
  if (exp) {
    vence = Math.min(vence, exp * 1000 - 2 * MINUTO);
    fresca = Math.min(fresca, vence);
  }
  const entrada: Entrada = { cuerpo, fresca, vence };
  if (fresca > ahora) guardar(clave, entrada);
  return entrada;
}

function guardar(clave: string, entrada: Entrada): void {
  cache.delete(clave);
  cache.set(clave, entrada);
  // La más vieja primero (orden de inserción de Map).
  while (cache.size > MAX_ENTRADAS) cache.delete(cache.keys().next().value!);
}

/** Espera lugar en la ventana de 5 s; si habría que esperar demasiado, desiste. */
async function turno(): Promise<boolean> {
  const limite = Date.now() + 6_000;
  for (;;) {
    const ahora = Date.now();
    while (marcas.length && ahora - marcas[0] > VENTANA_MS) marcas.shift();
    if (marcas.length < MAX_POR_VENTANA) {
      marcas.push(ahora);
      return true;
    }
    const espera = VENTANA_MS - (ahora - marcas[0]) + 50;
    if (ahora + espera > limite) return false;
    await new Promise((r) => setTimeout(r, espera));
  }
}

function responder(entrada: Entrada, estado: string): Response {
  const segundos = Math.max(0, Math.floor((entrada.fresca - Date.now()) / 1000));
  return new Response(entrada.cuerpo, { headers: encabezados(Math.min(segundos, 300), estado) });
}

function encabezados(maxAge: number, estado: string): HeadersInit {
  return {
    ...CORS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': maxAge ? `public, max-age=${maxAge}` : 'no-store',
    'X-Cache': estado,
  };
}

/** Mismo formato de error que Deezer, para que el cliente lo maneje igual. */
function errorDeezer(code: number, message: string): string {
  return JSON.stringify({ error: { type: 'Proxy', message, code } });
}

function error(status: number, message: string): Response {
  return new Response(errorDeezer(status, message), { status, headers: encabezados(0, 'ERROR') });
}
