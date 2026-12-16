-- Esquema inicial de AdivinameEsta: perfiles, temas del día y partidas.
-- La seguridad está en RLS: el navegador usa la clave pública, así que cada tabla
-- dice explícitamente quién puede leer y quién puede escribir.

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

-- "Hoy" en Argentina: el día cambia a medianoche de Buenos Aires, no de UTC.
create function public.hoy_ar()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date;
$$;

-- ---------------------------------------------------------------------------
-- Perfiles: uno por usuario (también los anónimos)
-- ---------------------------------------------------------------------------

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text check (char_length(nombre) between 1 and 40),
  rol text not null default 'jugador' check (rol in ('jugador', 'admin')),
  racha_actual integer not null default 0 check (racha_actual >= 0),
  mejor_racha integer not null default 0 check (mejor_racha >= 0),
  ultima_fecha date,
  creado_en timestamptz not null default now()
);

comment on table public.perfiles is
  'Datos de cada jugador. El rol y la racha solo los cambia la base (o el dueño desde el panel).';

alter table public.perfiles enable row level security;

create policy "cada uno ve su perfil"
  on public.perfiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "cada uno edita su perfil"
  on public.perfiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Del perfil, el jugador solo puede cambiar su nombre: rol y racha quedan protegidos.
revoke insert, update, delete on public.perfiles from anon, authenticated;
grant update (nombre) on public.perfiles to authenticated;

-- Cada usuario nuevo (anónimo o con cuenta) arranca con su perfil.
create function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id) values (new.id);
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ¿El usuario actual es administrador? (Para las reglas y para el guard de /admin.)
create function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Temas del día: los elige el admin en el backoffice
-- ---------------------------------------------------------------------------

create table public.temas_del_dia (
  fecha date not null,
  orden smallint not null check (orden between 1 and 5),
  deezer_track_id bigint not null,
  titulo text not null,
  artista text not null,
  anio smallint check (anio between 1900 and 2100),
  dificultad smallint check (dificultad between 1 and 5),
  primary key (fecha, orden),
  unique (fecha, deezer_track_id)
);

comment on table public.temas_del_dia is
  'Los 5 temas de cada día. Solo metadatos: el audio siempre se pide a Deezer.';

alter table public.temas_del_dia enable row level security;

-- Todos ven los temas de hoy y de días anteriores; los de días futuros, solo el admin
-- (si no, se podrían espiar las respuestas de mañana).
create policy "todos ven los temas hasta hoy"
  on public.temas_del_dia for select
  to anon, authenticated
  using (fecha <= public.hoy_ar() or (select public.es_admin()));

create policy "solo el admin carga temas"
  on public.temas_del_dia for insert
  to authenticated
  with check ((select public.es_admin()));

create policy "solo el admin cambia temas"
  on public.temas_del_dia for update
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

create policy "solo el admin borra temas"
  on public.temas_del_dia for delete
  to authenticated
  using ((select public.es_admin()));

-- ---------------------------------------------------------------------------
-- Partidas: una por usuario por día (modo diario)
-- ---------------------------------------------------------------------------

create table public.partidas (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha date not null,
  -- En qué intento acertó cada tema (0 = primer fragmento … 5 = último); null = no salió.
  intentos smallint[] not null check (array_length(intentos, 1) = 5),
  puntos smallint not null check (puntos between 0 and 500),
  creada_en timestamptz not null default now(),
  primary key (usuario_id, fecha)
);

comment on table public.partidas is
  'Resultado del modo diario. Se escribe con una función de la base (que calcula puntos y racha), no directo.';

alter table public.partidas enable row level security;

create policy "cada uno ve sus partidas"
  on public.partidas for select
  to authenticated
  using (usuario_id = (select auth.uid()));

-- Sin políticas de insert/update/delete: nadie escribe partidas desde el navegador.
revoke insert, update, delete on public.partidas from anon, authenticated;
