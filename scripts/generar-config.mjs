// Arma `src/app/core/config/config-local.ts` con los datos de conexión que están en `.env`
// (o en variables de entorno, como en el CI). Ese archivo no se sube al repo: así ni la URL
// del proyecto de Supabase ni su clave quedan en git.
//
// Corre solo antes de `npm start`, `npm test` y `npm run build`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const DESTINO = 'src/app/core/config/config-local.ts';
/** Valores de relleno: la app compila (CI) pero no se conecta a nada. */
const SIN_CONFIGURAR = {
  SUPABASE_URL: 'https://falta-configurar.supabase.co',
  SUPABASE_CLAVE_PUBLICA: '',
};

try {
  process.loadEnvFile();
} catch {
  // Sin .env: se usan las variables de entorno, si hay.
}

const faltan = Object.keys(SIN_CONFIGURAR).filter((nombre) => !process.env[nombre]?.trim());
if (faltan.length) {
  console.warn(
    `[config] Faltan ${faltan.join(' y ')} en .env (ver .env.example): ` +
      'la app va a compilar, pero no se va a conectar a Supabase.',
  );
}
const valor = (nombre) => process.env[nombre]?.trim() || SIN_CONFIGURAR[nombre];

const contenido = `// Generado por scripts/generar-config.mjs desde .env. No editar ni subir al repo.
export const CONFIG_LOCAL = {
  supabaseUrl: ${JSON.stringify(valor('SUPABASE_URL').replace(/\/+$/, ''))},
  supabaseClavePublica: ${JSON.stringify(valor('SUPABASE_CLAVE_PUBLICA'))},
} as const;
`;

// Si no cambió, no se reescribe (así `ng serve` no recompila de gusto).
let anterior = '';
try {
  anterior = readFileSync(DESTINO, 'utf8');
} catch {
  // Todavía no existe.
}
if (anterior !== contenido) {
  mkdirSync(dirname(DESTINO), { recursive: true });
  writeFileSync(DESTINO, contenido);
}
