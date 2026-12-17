-- Catálogo del juego (bandas + temas populares) guardado en la base.
-- Lo arma el admin desde el backoffice consultando a Deezer UNA vez, y los jugadores
-- lo leen de acá: así el buscador no le pide nada a Deezer por cada jugador y la cuota
-- de Deezer (~50 consultas cada 5 s por IP) no depende de cuánta gente juegue.
--
-- Es una sola fila (id = 1): el juego siempre lo lee entero y así no lo corta el
-- límite de filas de la API (max_rows). Solo metadatos: nunca audio.

create table public.catalogo (
  id smallint primary key default 1 check (id = 1),
  -- La lista de bandas que eligió el admin (en el orden en que las cargó).
  bandas text[] not null check (cardinality(bandas) between 1 and 200),
  -- [{ "id": 123, "nombre": "Soda Stereo", "fans": 1234567 }, …]
  artistas jsonb not null check (jsonb_typeof(artistas) = 'array'),
  -- Temas populares de cada banda, en el formato del juego (sin URL de audio: vence).
  temas jsonb not null check (jsonb_typeof(temas) = 'array'),
  actualizado_en timestamptz not null default now()
);

comment on table public.catalogo is
  'Bandas y temas populares del juego (una sola fila). Lo escribe el admin; lo leen todos.';

alter table public.catalogo enable row level security;

create policy "todos ven el catálogo"
  on public.catalogo for select
  to anon, authenticated
  using (true);

create policy "solo el admin carga el catálogo"
  on public.catalogo for insert
  to authenticated
  with check ((select public.es_admin()));

create policy "solo el admin cambia el catálogo"
  on public.catalogo for update
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

grant select on public.catalogo to anon, authenticated;
grant insert, update on public.catalogo to authenticated;

-- La fecha de actualización la pone la base (no se puede falsear desde el navegador).
create function public.catalogo_al_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger al_guardar_catalogo
  before insert or update on public.catalogo
  for each row execute function public.catalogo_al_guardar();
