// Genera el diccionario de Palabrita a partir de la lista de npm `an-array-of-spanish-words`
// (MIT) + scripts/diccionario/extra.txt, menos scripts/diccionario/groserias.txt.
//
//   npm run diccionario
//
// Escribe public/diccionario/palabras-{5,6}.<hash>.txt: todas las palabras de ese largo
// pegadas, sin separadores, ordenadas (así se busca con búsqueda binaria sin parsear nada),
// y src/app/palabrita/diccionario/archivos.ts con los nombres. El hash del contenido en el
// nombre hace que el navegador y el service worker no se queden con una lista vieja.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOLO_LETRAS, normalizarPalabra } from '../src/app/palabrita/diccionario/normalizar.ts';

const LARGOS = [5, 6];
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

const leerLista = (archivo) =>
  readFileSync(join(raiz, 'scripts/diccionario', archivo), 'utf8')
    .split(/\r?\n/)
    .map((linea) => linea.replace(/#.*/, ''))
    .filter((linea) => linea.trim())
    .map(normalizarPalabra);

const groserias = new Set(leerLista('groserias.txt'));
const todas = [...require('an-array-of-spanish-words'), ...leerLista('extra.txt')].map(
  normalizarPalabra,
);

/** Controles mínimos antes de escribir nada: si falla, no se pisa la lista anterior. */
const DEBEN_ESTAR = ['AGENTE', 'MATES', 'CHABON', 'BONDI', 'NIÑOS'];
function comprobar(largo, palabras) {
  const faltan = DEBEN_ESTAR.filter((p) => p.length === largo && !palabras.has(p));
  const coladas = [...groserias].filter((p) => palabras.has(p));
  if (faltan.length || coladas.length || palabras.size < 5000) {
    throw new Error(
      `Lista de ${largo} letras rara: faltan [${faltan}], groserías [${coladas}], ${palabras.size} palabras`,
    );
  }
}

const listas = LARGOS.map((largo) => {
  const palabras = [
    ...new Set(
      todas.filter((p) => p.length === largo && SOLO_LETRAS.test(p) && !groserias.has(p)),
    ),
  ].sort(); // orden por código: el mismo que usa la búsqueda binaria (< y >)
  comprobar(largo, new Set(palabras));
  return { largo, palabras };
});

const carpeta = join(raiz, 'public/diccionario');
mkdirSync(carpeta, { recursive: true });
for (const viejo of readdirSync(carpeta).filter((f) => /^palabras-\d\./.test(f))) {
  rmSync(join(carpeta, viejo));
}

const archivos = {};
for (const { largo, palabras } of listas) {
  const contenido = palabras.join('');
  const hash = createHash('sha1').update(contenido).digest('hex').slice(0, 8);
  const nombre = `palabras-${largo}.${hash}.txt`;
  writeFileSync(join(carpeta, nombre), contenido, 'utf8');
  archivos[largo] = `diccionario/${nombre}`;
  console.log(`${largo} letras: ${palabras.length} palabras → ${nombre} (${Buffer.byteLength(contenido)} B)`);
}

writeFileSync(
  join(raiz, 'src/app/palabrita/diccionario/archivos.ts'),
  `// Generado por scripts/generar-diccionario.mjs: no editar a mano.\n` +
    `export const ARCHIVOS_DICCIONARIO: Readonly<Record<number, string>> = ${JSON.stringify(archivos, null, 2)};\n`,
  'utf8',
);
