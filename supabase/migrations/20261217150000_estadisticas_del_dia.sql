-- Resultados de la gente: cada jugador (con cuenta o anónimo) guarda su partida al
-- terminar, y cualquiera puede ver cómo le fue a todos con los temas de un día.
--
-- La tabla `partidas` sigue cerrada: nadie la lee ni la escribe directo desde el
-- navegador (salvo sus propias filas). Todo pasa por estas dos funciones.

-- ---------------------------------------------------------------------------
-- guardar_partida: la del usuario actual, una sola vez por día
-- ---------------------------------------------------------------------------
-- p_intentos: en qué intento acertó cada uno de los 3 temas (0 … 4), null = no salió.
-- Los puntos los calcula la base (100/80/60/40/20). Si ya había guardado ese día, no
-- cambia nada: vale el primer resultado. También actualiza la racha del perfil.

create function public.guardar_partida(p_fecha date, p_intentos smallint[])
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

  -- Racha: días seguidos jugados (solo la primera vez que guarda ese día).
  if v_guardadas > 0 then
    update public.perfiles
       set racha_actual = case when ultima_fecha = p_fecha - 1 then racha_actual + 1 else 1 end,
           mejor_racha = greatest(
             mejor_racha,
             case when ultima_fecha = p_fecha - 1 then racha_actual + 1 else 1 end
           ),
           ultima_fecha = p_fecha
     where id = v_usuario
       and (ultima_fecha is null or ultima_fecha < p_fecha);
  end if;
end;
$$;

revoke execute on function public.guardar_partida(date, smallint[]) from public, anon;
grant execute on function public.guardar_partida(date, smallint[]) to authenticated;

-- ---------------------------------------------------------------------------
-- estadisticas_del_dia: cómo le fue a todos (sin datos de nadie en particular)
-- ---------------------------------------------------------------------------
-- Devuelve:
--   { "jugadores": 42,
--     "puntos": [cantidad con 0, con 20, …, con 300],      -- 16 posiciones
--     "temas": [ { "orden": 1, "aciertos": [en el 1.º, …, en el 5.º], "no_salio": 3 }, … ] }

create function public.estadisticas_del_dia(p_fecha date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with dia as (
    select intentos, puntos from public.partidas
    where fecha = p_fecha and p_fecha <= public.hoy_ar()
  ),
  por_tema as (
    select t.orden,
           jsonb_build_array(
             count(*) filter (where t.intento = 0),
             count(*) filter (where t.intento = 1),
             count(*) filter (where t.intento = 2),
             count(*) filter (where t.intento = 3),
             count(*) filter (where t.intento = 4)
           ) as aciertos,
           count(*) filter (where t.intento is null) as no_salio
    from dia, unnest(dia.intentos) with ordinality as t(intento, orden)
    group by t.orden
  )
  select jsonb_build_object(
    'jugadores', (select count(*) from dia),
    'puntos', (
      select jsonb_agg((select count(*) from dia where dia.puntos = p.valor) order by p.valor)
      from generate_series(0, 300, 20) as p(valor)
    ),
    'temas', coalesce(
      (select jsonb_agg(jsonb_build_object('orden', orden, 'aciertos', aciertos, 'no_salio', no_salio)
                        order by orden)
       from por_tema),
      '[]'::jsonb
    )
  );
$$;

revoke execute on function public.estadisticas_del_dia(date) from public;
grant execute on function public.estadisticas_del_dia(date) to anon, authenticated;

-- Para agregar rápido las partidas de un día.
create index partidas_por_fecha on public.partidas (fecha);
