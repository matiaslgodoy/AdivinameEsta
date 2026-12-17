# Backups de la base

El workflow [`backup.yml`](../.github/workflows/backup.yml) corre todos los días a las 04:00
(Buenos Aires) y deja un artifact `backup-AAAA-MM-DD.tar.gz.gpg` por 30 días
(Actions → "Backup de la base" → la corrida → Artifacts). También se puede correr a mano
con "Run workflow".

Adentro, cifrado con `BACKUP_PASSPHRASE`:

| Archivo      | Qué tiene                                                                  |
| ------------ | -------------------------------------------------------------------------- |
| `roles.sql`  | Roles propios de la base                                                    |
| `schema.sql` | Estructura (tablas, funciones, RLS). También está en `supabase/migrations/` |
| `data.sql`   | Datos de todas las tablas, incluidos `auth.users` y los perfiles            |

## Descifrar

```bash
gpg -d backup-2026-12-17.tar.gz.gpg | tar -xz   # pide la frase
```

En Windows, `gpg` viene con Git for Windows (correrlo desde Git Bash).

## Restaurar

**Un error chico** (por ejemplo, alguien cambió los temas de un día): buscá en `data.sql`
las filas de esa tabla y volvé a cargarlas a mano desde el SQL Editor. No hace falta
restaurar todo.

**Todo, en un proyecto nuevo de Supabase** (o en cualquier Postgres 17):

```bash
psql "$URL_DEL_PROYECTO_NUEVO" \
  --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql
```

`session_replication_role = replica` desactiva triggers y claves foráneas mientras se cargan
los datos (si no, el trigger que crea perfiles chocaría con los perfiles del backup).
Después hay que apuntar la app al proyecto nuevo (`SUPABASE_URL` y la clave pública en
`src/app/core/supabase/supabase.ts`).

## Migrar a otro lado

Los dumps son SQL de Postgres común: se cargan en cualquier Postgres. Lo único propio de
Supabase es el esquema `auth` (login) y las políticas que usan `auth.uid()`; fuera de
Supabase habría que reemplazar el login y la API REST.
