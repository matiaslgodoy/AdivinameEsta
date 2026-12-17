-- Palabrita: la palabra del día (5 o 6 letras, 6 intentos).
--
-- - palabras_del_dia: la elige el admin; nadie ve las de días futuros.
-- - partidas_palabra: una por usuario por día, se escribe solo con guardar_partida_palabra.
-- - La racha pasa a ser de todos los juegos: suma el día si terminaste cualquiera de los
--   juegos, aunque hayas perdido (marcar_dia_jugado, que usan los dos guardar_*).
-- - Primera palabra: AGENTE, el 2026-12-17.

-- ---------------------------------------------------------------------------
-- Racha compartida
-- ---------------------------------------------------------------------------
-- Días seguidos con al menos un juego terminado. Si ese día ya contaba (jugó otro juego),
-- no cambia nada. Solo la llaman otras funciones de la base, nunca el navegador.

create function public.marcar_dia_jugado(p_usuario uuid, p_fecha date)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.perfiles
     set racha_actual = case when ultima_fecha = p_fecha - 1 then racha_actual + 1 else 1 end,
         mejor_racha = greatest(
           mejor_racha,
           case when ultima_fecha = p_fecha - 1 then racha_actual + 1 else 1 end
         ),
         ultima_fecha = p_fecha
   where id = p_usuario
     and (ultima_fecha is null or ultima_fecha < p_fecha);
$$;

revoke execute on function public.marcar_dia_jugado(uuid, date) from public, anon, authenticated;

-- guardar_partida (rock nacional), igual que antes pero con la racha compartida.
create or replace function public.guardar_partida(p_fecha date, p_intentos smallint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_puntos smallint;
  v_guardadas integer;
begin
  if v_usuario is null then
    raise exception 'Hace falta una sesión (aunque sea anónima).' using errcode = '42501';
  end if;
  -- Hoy, o ayer para quien terminó justo pasada la medianoche.
  if p_fecha not between public.hoy_ar() - 1 and public.hoy_ar() then
    raise exception 'Solo se guarda la partida del día.' using errcode = '22023';
  end if;
  if coalesce(array_length(p_intentos, 1), 0) <> 3
     or exists (select 1 from unnest(p_intentos) i where i not between 0 and 4) then
    raise exception 'Intentos inválidos.' using errcode = '22023';
  end if;

  select coalesce(sum((array[100, 80, 60, 40, 20])[i + 1]), 0)
    into v_puntos
    from unnest(p_intentos) i;

  insert into public.partidas (usuario_id, fecha, intentos, puntos)
  values (v_usuario, p_fecha, p_intentos, v_puntos)
  on conflict (usuario_id, fecha) do nothing;
  get diagnostics v_guardadas = row_count;

  if v_guardadas > 0 then
    perform public.marcar_dia_jugado(v_usuario, p_fecha);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Palabras del día
-- ---------------------------------------------------------------------------

create table public.palabras_del_dia (
  fecha date primary key,
  -- En mayúsculas, sin tildes, con Ñ (como el diccionario del juego).
  palabra text not null check (palabra ~ '^[A-ZÑ]{5,6}$'),
  creada_en timestamptz not null default now()
);

comment on table public.palabras_del_dia is
  'La palabra de Palabrita de cada día. La elige el admin desde el backoffice.';

alter table public.palabras_del_dia enable row level security;

-- Igual que los temas: hasta hoy para todos; las de días futuros solo el admin.
create policy "todos ven las palabras hasta hoy"
  on public.palabras_del_dia for select
  to anon, authenticated
  using (fecha <= public.hoy_ar() or (select public.es_admin()));

create policy "solo el admin carga palabras"
  on public.palabras_del_dia for insert
  to authenticated
  with check ((select public.es_admin()));

create policy "solo el admin cambia palabras"
  on public.palabras_del_dia for update
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

create policy "solo el admin borra palabras"
  on public.palabras_del_dia for delete
  to authenticated
  using ((select public.es_admin()));

grant select on public.palabras_del_dia to anon, authenticated;
grant insert, update, delete on public.palabras_del_dia to authenticated;

-- guardar_palabra_del_dia: la carga, la cambia o (con null) la borra. Para el backoffice.
create function public.guardar_palabra_del_dia(p_fecha date, p_palabra text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede elegir la palabra del día.' using errcode = '42501';
  end if;
  if p_fecha < public.hoy_ar() then
    raise exception 'Ese día ya pasó: no se puede cambiar.' using errcode = '22023';
  end if;

  if p_palabra is null then
    delete from public.palabras_del_dia where fecha = p_fecha;
    return;
  end if;
  if p_palabra !~ '^[A-ZÑ]{5,6}$' then
    raise exception 'La palabra tiene que tener 5 o 6 letras, en mayúsculas y sin tildes.'
      using errcode = '22023';
  end if;

  insert into public.palabras_del_dia (fecha, palabra)
  values (p_fecha, p_palabra)
  on conflict (fecha) do update set palabra = excluded.palabra, creada_en = now();
end;
$$;

revoke execute on function public.guardar_palabra_del_dia(date, text) from public, anon;
grant execute on function public.guardar_palabra_del_dia(date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Partidas de Palabrita
-- ---------------------------------------------------------------------------

create table public.partidas_palabra (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha date not null,
  -- Las palabras que probó, en orden (la última es la correcta si acertó).
  intentos text[] not null check (array_length(intentos, 1) between 1 and 6),
  acerto boolean not null,
  creada_en timestamptz not null default now(),
  primary key (usuario_id, fecha)
);

comment on table public.partidas_palabra is
  'Resultado de Palabrita. Se escribe con guardar_partida_palabra (que chequea y suma la racha), no directo.';

alter table public.partidas_palabra enable row level security;

create policy "cada uno ve sus partidas de palabrita"
  on public.partidas_palabra for select
  to authenticated
  using (usuario_id = (select auth.uid()));

revoke insert, update, delete on public.partidas_palabra from anon, authenticated;
grant select on public.partidas_palabra to authenticated;

create index partidas_palabra_por_fecha on public.partidas_palabra (fecha);

-- guardar_partida_palabra: la del usuario actual, una sola vez por día.
-- Si acertó lo decide la base (comparando con la palabra del día), no el navegador.
-- Una partida terminada: o acertó en el último intento, o usó los 6 sin acertar.
create function public.guardar_partida_palabra(p_fecha date, p_intentos text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_palabra text;
  v_cantidad integer := coalesce(array_length(p_intentos, 1), 0);
  v_acerto boolean;
  v_guardadas integer;
begin
  if v_usuario is null then
    raise exception 'Hace falta una sesión (aunque sea anónima).' using errcode = '42501';
  end if;
  if p_fecha not between public.hoy_ar() - 1 and public.hoy_ar() then
    raise exception 'Solo se guarda la partida del día.' using errcode = '22023';
  end if;

  select palabra into v_palabra from public.palabras_del_dia where fecha = p_fecha;
  if v_palabra is null then
    raise exception 'Ese día no tiene palabra.' using errcode = '22023';
  end if;

  if v_cantidad not between 1 and 6
     or exists (
       select 1 from unnest(p_intentos) i
       where i is null or i !~ '^[A-ZÑ]+$' or char_length(i) <> char_length(v_palabra)
     ) then
    raise exception 'Intentos inválidos.' using errcode = '22023';
  end if;

  v_acerto := p_intentos[v_cantidad] = v_palabra;
  if not v_acerto and v_cantidad <> 6 then
    raise exception 'La partida no terminó.' using errcode = '22023';
  end if;
  if v_palabra = any (p_intentos[1:v_cantidad - 1]) then
    raise exception 'Intentos inválidos.' using errcode = '22023';
  end if;

  insert into public.partidas_palabra (usuario_id, fecha, intentos, acerto)
  values (v_usuario, p_fecha, p_intentos, v_acerto)
  on conflict (usuario_id, fecha) do nothing;
  get diagnostics v_guardadas = row_count;

  if v_guardadas > 0 then
    perform public.marcar_dia_jugado(v_usuario, p_fecha);
  end if;
end;
$$;

revoke execute on function public.guardar_partida_palabra(date, text[]) from public, anon;
grant execute on function public.guardar_partida_palabra(date, text[]) to authenticated;

-- estadisticas_palabra: cómo le fue a todos ese día (sin datos de nadie en particular).
--   { "jugadores": 42, "aciertos": [en el 1.º, …, en el 6.º], "no_salio": 5 }
create function public.estadisticas_palabra(p_fecha date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with dia as (
    select array_length(intentos, 1) as cantidad, acerto
    from public.partidas_palabra
    where fecha = p_fecha and p_fecha <= public.hoy_ar()
  )
  select jsonb_build_object(
    'jugadores', (select count(*) from dia),
    'aciertos', (
      select jsonb_agg((select count(*) from dia where acerto and cantidad = n) order by n)
      from generate_series(1, 6) as n
    ),
    'no_salio', (select count(*) from dia where not acerto)
  );
$$;

revoke execute on function public.estadisticas_palabra(date) from public;
grant execute on function public.estadisticas_palabra(date) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Primera palabra
-- ---------------------------------------------------------------------------

insert into public.palabras_del_dia (fecha, palabra)
values ('2026-12-17', 'AGENTE')
on conflict (fecha) do nothing;
