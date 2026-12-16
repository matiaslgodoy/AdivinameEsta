-- Guarda los temas de un día de una vez: borra los que había y carga los nuevos en
-- una sola transacción (si algo falla, el día queda como estaba).
-- Corre con los permisos de quien la llama (security invoker): RLS sigue mandando,
-- y además se chequea acá para dar un error claro.
--
-- p_temas: [] para vaciar el día (se juega al azar) o exactamente 3 temas en orden:
--   [{ "deezer_track_id": 123, "titulo": "…", "artista": "…", "anio": 1986, "dificultad": 2 }, …]

create function public.guardar_temas_del_dia(p_fecha date, p_temas jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede elegir los temas del día.' using errcode = '42501';
  end if;
  if p_fecha < public.hoy_ar() then
    raise exception 'Ese día ya pasó: no se puede cambiar.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_temas) <> 'array' or jsonb_array_length(p_temas) not in (0, 3) then
    raise exception 'Tienen que ser 3 temas (o ninguno para vaciar el día).' using errcode = '22023';
  end if;

  delete from public.temas_del_dia where fecha = p_fecha;

  insert into public.temas_del_dia (fecha, orden, deezer_track_id, titulo, artista, anio, dificultad)
  select
    p_fecha,
    t.orden::smallint,
    (t.tema ->> 'deezer_track_id')::bigint,
    t.tema ->> 'titulo',
    t.tema ->> 'artista',
    (t.tema ->> 'anio')::smallint,
    (t.tema ->> 'dificultad')::smallint
  from jsonb_array_elements(p_temas) with ordinality as t(tema, orden);
end;
$$;

revoke execute on function public.guardar_temas_del_dia(date, jsonb) from public, anon;
grant execute on function public.guardar_temas_del_dia(date, jsonb) to authenticated;
