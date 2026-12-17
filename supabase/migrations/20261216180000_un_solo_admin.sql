-- Endurece el backoffice:
-- 1. Puede haber como mucho UN admin. Aunque alguien lograra cambiar un rol, la base
--    rechaza un segundo admin. (El rol ya no se puede cambiar desde la API: solo el
--    dueño del proyecto, desde el panel o el SQL Editor.)
-- 2. Los temas de días pasados no se tocan más, ni siquiera el admin y ni siquiera
--    escribiendo directo en la tabla por la API REST (antes solo lo frenaba la RPC).

create unique index perfiles_un_solo_admin
  on public.perfiles (rol)
  where rol = 'admin';

drop policy "solo el admin carga temas" on public.temas_del_dia;
drop policy "solo el admin cambia temas" on public.temas_del_dia;
drop policy "solo el admin borra temas" on public.temas_del_dia;

create policy "solo el admin carga temas de hoy en adelante"
  on public.temas_del_dia for insert
  to authenticated
  with check ((select public.es_admin()) and fecha >= public.hoy_ar());

create policy "solo el admin cambia temas de hoy en adelante"
  on public.temas_del_dia for update
  to authenticated
  using ((select public.es_admin()) and fecha >= public.hoy_ar())
  with check ((select public.es_admin()) and fecha >= public.hoy_ar());

create policy "solo el admin borra temas de hoy en adelante"
  on public.temas_del_dia for delete
  to authenticated
  using ((select public.es_admin()) and fecha >= public.hoy_ar());
