-- Nuevas reglas: 3 temas por partida y 5 fragmentos (0,5 · 1 · 2 · 5 · 15 s),
-- con 100/80/60/40/20 puntos. Máximo por partida: 300.

alter table public.temas_del_dia
  drop constraint temas_del_dia_orden_check,
  add constraint temas_del_dia_orden_check check (orden between 1 and 3);

alter table public.partidas
  drop constraint partidas_intentos_check,
  add constraint partidas_intentos_check check (array_length(intentos, 1) = 3),
  drop constraint partidas_puntos_check,
  add constraint partidas_puntos_check check (puntos between 0 and 300);

comment on column public.partidas.intentos is
  'En qué intento acertó cada tema (0 = primer fragmento … 4 = último); null = no salió.';
