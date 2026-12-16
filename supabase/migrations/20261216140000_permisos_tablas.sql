-- Permisos de tabla para la Data API.
-- Los proyectos nuevos de Supabase ya no dan permisos por defecto a anon/authenticated
-- sobre las tablas de public: sin estos grant, la API responde "permission denied"
-- aunque RLS lo permita. RLS sigue decidiendo qué filas ve y toca cada uno.

-- Perfiles: cada uno lee el suyo (el update del nombre ya está dado por columna).
grant select on public.perfiles to authenticated;

-- Temas del día: todos leen (RLS esconde los futuros); escribe solo el admin (RLS).
grant select on public.temas_del_dia to anon, authenticated;
grant insert, update, delete on public.temas_del_dia to authenticated;

-- Partidas: cada uno lee las suyas; se escriben solo desde funciones de la base.
grant select on public.partidas to authenticated;
